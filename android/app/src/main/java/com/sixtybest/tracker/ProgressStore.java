package com.sixtybest.tracker;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

final class ProgressStore {
    private static final String PREF = "progress";
    private static final int[][] WALKS = {
        {10,0,10,0,12,0,0},{12,0,14,0,15,0,0},{15,0,16,0,17,10,0},
        {18,0,18,0,20,12,0},{20,0,21,0,22,14,0},{22,0,23,0,25,15,0},
        {25,0,25,0,27,16,0},{27,0,28,0,30,18,0},{30,0,20,0}
    };
    private static final int[] SETS = {1,1,1,2,2,2,2,2,2};
    private static final int[] REPS = {5,6,8,6,7,8,9,10,10};
    private static final int[] HOLDS = {10,12,15,15,18,20,22,25,25};

    static String today() { return LocalDate.now().toString(); }

    static String[] tasks(int day) {
        int w = (day - 1) / 7, i = (day - 1) % 7;
        int walk = WALKS[w][i];
        if (walk > 0) return new String[]{"הליכה של " + walk + " דקות"};
        if (i != 1 && (i != 3 || w == 8)) return new String[]{"לקחתי יום מנוחה"};
        String multiplier = SETS[w] == 1 ? "" : SETS[w] + " סבבים × ";
        String amount = multiplier + REPS[w];
        String[] result = w >= 2 ? new String[5] : new String[4];
        result[0] = "החלקת עקב · " + amount + " לכל צד";
        result[1] = "יד ורגל נגדיות · " + amount + " לכל צד";
        result[2] = "קימה מכיסא · " + amount;
        result[3] = "דחיפה מול קיר · " + amount;
        if (w >= 2) result[4] = "פלאנק מול קיר · " + multiplier + HOLDS[w] + " שנ׳";
        return result;
    }

    private static int nextUnfinished(JSONObject completed) {
        for (int day = 1; day <= 60; day++)
            if (!completed.has(Integer.toString(day))) return day;
        return 60;
    }

    private static JSONObject fresh() throws JSONException {
        return new JSONObject().put("date", today()).put("active", 1)
                .put("checks", new JSONArray()).put("completed", new JSONObject())
                .put("restarted", false);
    }

    private static void persist(Context c, JSONObject state) {
        c.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
            .putString("state", state.toString()).commit();
    }

    static synchronized JSONObject load(Context c) {
        try {
            String raw = c.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString("state", null);
            JSONObject state = raw == null ? fresh() : new JSONObject(raw);
            String oldDate = state.getString("date");
            if (today().compareTo(oldDate) > 0) {
                JSONObject completed = state.getJSONObject("completed");
                boolean missed = !completed.has(Integer.toString(state.getInt("active")));
                state.put("restarted", missed && state.getJSONArray("checks").length() > 0);
                state.put("date", today()).put("active", nextUnfinished(completed)).put("checks", new JSONArray());
            }
            if (raw == null || !oldDate.equals(state.getString("date"))) persist(c, state);
            return state;
        } catch (JSONException e) {
            try { JSONObject state = fresh(); persist(c, state); return state; }
            catch (JSONException impossible) { throw new IllegalStateException(impossible); }
        }
    }

    static boolean checked(JSONObject state, int index) {
        JSONArray checks = state.optJSONArray("checks");
        if (checks != null) for (int i = 0; i < checks.length(); i++)
            if (checks.optInt(i, -1) == index) return true;
        return false;
    }

    static synchronized JSONObject setTask(Context c, String date, int day, int index, boolean value) {
        JSONObject state = load(c);
        try {
            JSONObject completed = state.getJSONObject("completed");
            String key = Integer.toString(day);
            if (!today().equals(date) || !date.equals(state.getString("date"))
                || day != state.getInt("active") || index < 0 || index >= tasks(day).length
                || (completed.has(key) && !date.equals(completed.optString(key)))) return state;
            JSONArray checks = new JSONArray();
            for (int i = 0; i < tasks(day).length; i++)
                if (i == index ? value : checked(state, i)) checks.put(i);
            state.put("checks", checks);
            if (checks.length() == tasks(day).length) completed.put(key, date);
            else completed.remove(key);
            persist(c, state);
            return state;
        } catch (JSONException e) { return state; }
    }

    static synchronized JSONObject finishDay(Context c, String date, int day, boolean complete) {
        JSONObject state = load(c);
        try {
            JSONObject completed = state.getJSONObject("completed");
            String key = Integer.toString(day);
            if (!today().equals(date) || !date.equals(state.getString("date"))
                || day != state.getInt("active")
                || (completed.has(key) && !date.equals(completed.optString(key)))) return state;
            JSONArray checks = new JSONArray();
            if (complete) {
                for (int index = 0; index < tasks(day).length; index++) checks.put(index);
                completed.put(key, date);
            } else {
                completed.remove(key);
            }
            state.put("checks", checks);
            persist(c, state);
        } catch (JSONException e) { return state; }
        return state;
    }

    static String summary(int day) {
        int w = (day - 1) / 7, i = (day - 1) % 7;
        int walk = WALKS[w][i];
        if (walk > 0) return "הליכה " + walk + " דקות";
        if (i != 1 && (i != 3 || w == 8)) return "יום מנוחה";
        String sets = SETS[w] == 1 ? "סבב אחד" : SETS[w] + " סבבים";
        return sets + " × " + REPS[w] + " חזרות\n"
            + "החלקת עקב · יד/רגל\n"
            + "קימה מכיסא · דחיפה לקיר"
            + (w >= 2 ? "\nפלאנק מול קיר · " + HOLDS[w] + " שנ׳" : "");
    }

    static int streak(JSONObject state) {
        JSONObject completed = state.optJSONObject("completed");
        Set<String> dates = new HashSet<>();
        if (completed != null) {
            Iterator<String> keys = completed.keys();
            while (keys.hasNext()) { String date = completed.optString(keys.next(), ""); if (!date.isEmpty()) dates.add(date); }
        }
        LocalDate cursor = LocalDate.now();
        if (!dates.contains(cursor.toString())) cursor = cursor.minusDays(1);
        int result = 0;
        while (dates.contains(cursor.toString())) { result++; cursor = cursor.minusDays(1); }
        return result;
    }
}
