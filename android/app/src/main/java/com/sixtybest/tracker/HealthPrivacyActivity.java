package com.sixtybest.tracker;
import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;
public class HealthPrivacyActivity extends Activity {
    @Override public void onCreate(Bundle state){super.onCreate(state);TextView text=new TextView(this);text.setText("60 for the Best — פרטיות\n\nאם בחרת להתחבר ל־Health Connect, האפליקציה קוראת את סך הצעדים של היום בלבד כדי להציג אותם באפליקציה ובווידג׳ט. הנתונים אינם נשלחים לשרת. אפשר לנתק את החיבור ולבטל הרשאה בהגדרות Android. הצעדים אינם חובה ואינם משפיעים על הרצף.");text.setTextSize(18);text.setPadding(30,30,30,30);setContentView(text);}
}
