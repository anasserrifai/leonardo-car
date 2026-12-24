package com.leonardo.car;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.text.SimpleDateFormat;
import java.util.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
  static final String BASE="https://leonardo-car-justme-aee1.vercel.app";
  static final int BG=0xFF070707, CARD=0xFF141414, GOLD=0xFFD4AF37, GOLD2=0xFFF1D27A, TXT=0xFFF5F1E6, MUT=0xFFB8B0A0, GREEN=0xFF2ECC71, RED=0xFFE74C3C, ORANGE=0xFFF39C12;
  LinearLayout root, content;
  JSONArray cars=new JSONArray(); JSONArray busy=new JSONArray();
  ExecutorService ex=Executors.newFixedThreadPool(4);
  Handler h=new Handler(Looper.getMainLooper());
  Map<String,Bitmap> imgCache=new HashMap<>();
  String screen="home"; boolean authed=true; String lang="fr"; LinearLayout bar; Button callBtn;
  String profName="", profPhone="", profAddr=""; boolean profEditing=false; String lastSyncHash="";
  final Runnable syncTick=new Runnable(){public void run(){fetchCars();h.postDelayed(this,5000);}};
  String L(String fr,String en,String ar){return lang.equals("ar")?ar:lang.equals("en")?en:fr;}
  void openWhatsApp(){try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/212706747447?text="+Uri.encode(L("Bonjour LEONARDO CAR, je souhaite louer une voiture à Casablanca.","Hello LEONARDO CAR, I would like to rent a car in Casablanca.","مرحباً LEONARDO CAR، أريد كراء سيارة في الدار البيضاء.")))));}catch(Exception e){callChooser();}}
  Button waBtn(String label){Button b=btn(label,true);b.setBackground(bg(0xFF25D366,26,0));b.setTextColor(0xFF062B16);b.setOnClickListener(v->openWhatsApp());return b;}
  LinearLayout infoBlock(String title,String body){LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);
    card.setBackground(bg(CARD,18,0xFFD4AF37));card.setPadding(dp(20),dp(18),dp(20),dp(18));pad(card,16,10,16,10);
    card.addView(tv(title,20,GOLD2,true));TextView x=tv(body,15,TXT,false);x.setLineSpacing(0,1.35f);pad(x,0,8,0,4);card.addView(x);return card;}
  void callChooser(){new AlertDialog.Builder(this).setTitle(L("Appeler LEONARDO CAR","Call LEONARDO CAR","اتصل بـ LEONARDO CAR")).setItems(new String[]{"\u260e 0706747447","\u260e 0674725532"},(d,w)->startActivity(new Intent(Intent.ACTION_DIAL,Uri.parse(w==0?"tel:+212706747447":"tel:+212674725532")))).setNegativeButton(L("Annuler","Cancel","إلغاء"),null).show();}

  int dp(int v){return (int)(v*getResources().getDisplayMetrics().density);}
  GradientDrawable bg(int c,int r,int stroke){GradientDrawable d=new GradientDrawable();d.setColor(c);d.setCornerRadius(dp(r));if(stroke>0)d.setStroke(dp(1),stroke);return d;}
  TextView tv(String s,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);t.setLineSpacing(0,1.15f);return t;}
  Button btn(String s,boolean primary){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setTextSize(16);b.setTypeface(Typeface.DEFAULT_BOLD);
    if(primary){b.setBackground(bg(GOLD,26,0));b.setTextColor(0xFF111111);}else{b.setBackground(bg(0x00000000,26,GOLD));b.setTextColor(GOLD2);}
    b.setMinHeight(dp(52));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,dp(54));p.setMargins(0,dp(8),0,dp(8));b.setLayoutParams(p);return b;}
  EditText input(String hint,int type){EditText e=new EditText(this);e.setHint(hint);e.setHintTextColor(MUT);e.setTextColor(TXT);e.setTextSize(16);
    e.setBackground(bg(0xFF0D0D0D,14,0xFF3A3220));e.setPadding(dp(16),dp(14),dp(16),dp(14));e.setInputType(type);
    LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(0,dp(6),0,dp(6));e.setLayoutParams(p);return e;}
  void pad(View v,int l,int t,int r,int b){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.setMargins(dp(l),dp(t),dp(r),dp(b));v.setLayoutParams(p);}

  protected void onCreate(Bundle s){super.onCreate(s);
    root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(BG);
    // header
    LinearLayout head=new LinearLayout(this);head.setOrientation(LinearLayout.HORIZONTAL);head.setGravity(Gravity.CENTER_VERTICAL);
    head.setPadding(dp(14),dp(10),dp(14),dp(10));head.setBackgroundColor(0xFF0A0A0A);
    TextView logo=tv("👑",22,GOLD,true);head.addView(logo);
    LinearLayout bt=new LinearLayout(this);bt.setOrientation(LinearLayout.VERTICAL);bt.setPadding(dp(8),0,0,0);
    bt.addView(tv("LEONARDO",17,TXT,true));bt.addView(tv("C A R",12,GOLD,true));head.addView(bt);
    View sp=new View(this);sp.setLayoutParams(new LinearLayout.LayoutParams(0,1,1));head.addView(sp);
    lang=getSharedPreferences("lc",MODE_PRIVATE).getString("lang","fr");
    Button call=new Button(this);callBtn=call;call.setText(L("☎ Appeler","☎ Call","☎ اتصل"));call.setAllCaps(false);call.setTextColor(0xFF111111);call.setTypeface(Typeface.DEFAULT_BOLD);
    call.setBackground(bg(GOLD,22,0));call.setPadding(dp(14),dp(8),dp(14),dp(8));
    call.setOnClickListener(v->callChooser());
    head.addView(call);root.addView(head);
    View line=new View(this);line.setBackgroundColor(0xFF2A2415);line.setLayoutParams(new LinearLayout.LayoutParams(-1,dp(1)));root.addView(line);
    ScrollView sv=new ScrollView(this);sv.setLayoutParams(new LinearLayout.LayoutParams(-1,0,1));
    content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);sv.addView(content);root.addView(sv);
    // language selector bottom (FR / EN / العربية)
    LinearLayout langBar=new LinearLayout(this);langBar.setOrientation(LinearLayout.HORIZONTAL);langBar.setGravity(Gravity.CENTER);
    langBar.setBackgroundColor(0xFF0A0A0A);langBar.setPadding(dp(40),dp(4),dp(40),dp(2));
    String[][] langs={{"FR","fr"},{"EN","en"},{"العربية","ar"}};
    for(String[] lg:langs){Button b=new Button(this);b.setText(lg[0]);b.setAllCaps(false);b.setTextSize(13);
      b.setTextColor(lg[1].equals(lang)?0xFF111111:GOLD2);b.setBackground(lg[1].equals(lang)?bg(GOLD,18,0):bg(0x00000000,18,GOLD));
      LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(38),1);lp.setMargins(dp(4),0,dp(4),0);b.setLayoutParams(lp);
      final String code=lg[1];b.setOnClickListener(v->{lang=code;getSharedPreferences("lc",MODE_PRIVATE).edit().putString("lang",code).apply();recreate();});
      langBar.addView(b);}
    root.addView(langBar);
    // bottom bar
    bar=new LinearLayout(this);bar.setOrientation(LinearLayout.HORIZONTAL);bar.setBackgroundColor(0xFF0A0A0A);bar.setPadding(dp(6),dp(6),dp(6),dp(10));
    String[][] items={{"🏠 "+L("Accueil","Home","الرئيسية"),"home"},{"🚗 "+L("Voitures","Cars","السيارات"),"cars"},{"📅 "+L("Réserver","Book","احجز"),"book"},{"ℹ️ "+L("Aide","Help","مساعدة"),"help"}};
    for(String[] it:items){Button b=new Button(this);b.setText(it[0]);b.setAllCaps(false);b.setTextSize(12);b.setTextColor(GOLD2);
      b.setBackgroundColor(0x00000000);b.setLayoutParams(new LinearLayout.LayoutParams(0,dp(50),1));
      final String dest=it[1];b.setOnClickListener(v->go(dest));bar.addView(b);}
    root.addView(bar);
    root.setLayoutDirection(lang.equals("ar")?View.LAYOUT_DIRECTION_RTL:View.LAYOUT_DIRECTION_LTR);
    setContentView(root);
    loadCache();showHome();fetchCars(); // open access: no sign in/up
  }
  protected void onResume(){super.onResume();h.removeCallbacks(syncTick);fetchCars();h.postDelayed(syncTick,5000);}
  protected void onPause(){h.removeCallbacks(syncTick);super.onPause();}
  void go(String d){screen=d;
    if(d.equals("home"))showHome();else if(d.equals("cars"))showCars();else if(d.equals("book"))showBook(null);else showHelp();}
  void clear(){content.removeAllViews();}

  void showHome(){clear();
    LinearLayout hero=new LinearLayout(this);hero.setOrientation(LinearLayout.VERTICAL);hero.setPadding(dp(20),dp(26),dp(20),dp(20));
    // logo between top banner and "Location de voitures premium"
    ImageView heroLogo=new ImageView(this);heroLogo.setImageResource(R.drawable.logo);
    heroLogo.setScaleType(ImageView.ScaleType.CENTER_CROP);heroLogo.setContentDescription("LEONARDO CAR");
    heroLogo.setOutlineProvider(new ViewOutlineProvider(){public void getOutline(View v,Outline o){o.setOval(0,0,v.getWidth(),v.getHeight());}});
    heroLogo.setClipToOutline(true);
    LinearLayout.LayoutParams lpLogo=new LinearLayout.LayoutParams(dp(180),dp(180));
    lpLogo.gravity=Gravity.CENTER_HORIZONTAL;lpLogo.setMargins(0,0,0,dp(22));heroLogo.setLayoutParams(lpLogo);
    hero.addView(heroLogo);
    hero.addView(tv(L("Location de voitures premium","Premium car rental","كراء سيارات فاخرة"),13,GOLD,true));
    TextView h1=tv("LEONARDO CAR\n"+L("Casablanca · Mohammedia · Bouznika","Casablanca · Mohammedia · Bouznika","الدار البيضاء · المحمدية · بوزنيقة"),30,TXT,true);pad(h1,0,8,0,8);hero.addView(h1);
    hero.addView(tv(L("Véhicules récents, assurance incluse. Disponible immédiatement à Casablanca et Mohammedia. Livraison par notre convoyeur à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé, service 24/7. Réservez en ligne, confirmation par notre équipe.","Recent vehicles, insurance included. Available immediately in Casablanca and Mohammedia. Delivery by our driver in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport, 24/7 service. Book online, confirmation by our team.","سيارات حديثة، التأمين مشمول. متاحة فوراً في الدار البيضاء والمحمدية. التوصيل بواسطة سائقنا في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا، خدمة 24/7. احجز عبر الإنترنت والتأكيد من فريقنا."),16,MUT,false));
    Button r=btn("📅 "+L("Réserver maintenant","Book now","احجز الآن"),true);r.setOnClickListener(v->go("book"));hero.addView(r);
    hero.addView(waBtn("💬 "+L("WhatsApp — réponse rapide","WhatsApp — fast reply","واتساب — رد سريع")));
    Button c=btn("🚗 "+L("Voir nos véhicules","See our cars","شاهد سياراتنا"),false);c.setOnClickListener(v->go("cars"));hero.addView(c);
    content.addView(hero);
    // trust
    String[] trust={"🛡️ "+L("Assurance incluse","Insurance included","التأمين مشمول"),"✅ "+L("Disponible immédiatement à Casablanca et Mohammedia","Available immediately in Casablanca and Mohammedia","متاحة فوراً في الدار البيضاء والمحمدية"),"🚗 "+L("Livraison par notre convoyeur : Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé","Delivery by our driver: Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport","التوصيل بواسطة سائقنا: الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا"),"🕐 "+L("Service 24/7","24/7 service","خدمة 24/7")+" — 0706747447 / 0674725532"};
    for(String t:trust){TextView x=tv(t,15,TXT,false);x.setBackground(bg(CARD,14,0xFF2A2415));x.setPadding(dp(16),dp(13),dp(16),dp(13));pad(x,16,5,16,5);content.addView(x);}
    LinearLayout ent=infoBlock("🏢 "+L("Entreprises & voyageurs d'affaires","Businesses & business travellers","الشركات ورجال الأعمال"),
      L("Location longue durée, plusieurs véhicules, livraison bureau ou hôtel par notre convoyeur à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé. Tarifs semaine et mois sur demande.","Long-term rental, several cars, delivery to your office or hotel by our driver in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport. Weekly and monthly rates on request.","كراء طويل المدة، عدة سيارات، التوصيل إلى المكتب أو الفندق بواسطة سائقنا في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا. أثمنة الأسبوع والشهر عند الطلب."));
    Button devis=btn(L("Demander un devis entreprise","Request a business quote","اطلب عرضاً للشركات"),true);
    devis.setOnClickListener(v->showBook(null));ent.addView(devis);content.addView(ent);
    content.addView(infoBlock("🛡️ "+L("Conditions en toute transparence","Transparent rental terms","شروط واضحة بشفافية"),
      "• "+L("Assurance incluse dans le tarif affiché par jour.","Insurance included in the displayed daily rate.","التأمين مشمول في الثمن اليومي المعروض.")+"\n• "+
      L("Prix par jour affiché sur chaque véhicule ; tarifs spéciaux semaine et mois sur demande.","Daily price shown on every car; special weekly and monthly rates on request.","الثمن اليومي معروض على كل سيارة؛ أثمنة خاصة للأسبوع والشهر عند الطلب.")+"\n• "+
      L("Caution, franchise, kilométrage, carburant, âge et permis : confirmés clairement avant la remise des clés, sans mauvaise surprise.","Deposit, excess, mileage, fuel, age and licence: clearly confirmed before the keys are handed over, with no unpleasant surprises.","الضمان والتحمل والكيلومترات والوقود والسن ورخصة السياقة: تؤكد بوضوح قبل تسليم المفاتيح، دون أي مفاجآت.")+"\n• "+
      L("Disponible immédiatement à Casablanca et Mohammedia. Livraison par notre convoyeur à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé, service 24/7.","Available immediately in Casablanca and Mohammedia. Delivery by our driver in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport, 24/7 service.","متاحة فوراً في الدار البيضاء والمحمدية. التوصيل بواسطة سائقنا في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا، خدمة 24/7.")));
    TextView title=tv(L("Nos véhicules","Our cars","سياراتنا"),24,TXT,true);title.setGravity(Gravity.CENTER);pad(title,16,22,16,4);content.addView(title);
    TextView sub=tv(cars.length()>0?cars.length()+" "+L("véhicules — prix par jour, réservation directe","cars — price per day, direct booking","سيارة — الثمن لليوم، حجز مباشر"):L("Chargement des véhicules…","Loading cars…","جاري تحميل السيارات…"),14,MUT,false);
    sub.setGravity(Gravity.CENTER);pad(sub,16,0,16,10);content.addView(sub);
    addCarCards(6);
    Button all=btn(L("Voir tous les véhicules","See all cars","شاهد كل السيارات"),false);all.setOnClickListener(v->go("cars"));pad(all,16,8,16,24);content.addView(all);
  }
  void showCars(){clear();
    Button topBook=btn("📅 "+L("Réserver maintenant","Book now","احجز الآن"),true);topBook.setOnClickListener(v->go("book"));pad(topBook,16,16,16,4);content.addView(topBook);
    TextView title=tv(L("Nos véhicules","Our cars","سياراتنا"),26,TXT,true);title.setGravity(Gravity.CENTER);pad(title,16,20,16,4);content.addView(title);
    TextView sub=tv(L("Prix affichés par jour — réservation directe en ligne","Prices per day — direct online booking","الأثمنة لليوم — حجز مباشر عبر الإنترنت"),14,MUT,false);sub.setGravity(Gravity.CENTER);pad(sub,16,0,16,12);content.addView(sub);
    if(cars.length()==0){TextView x=tv(L("Chargement… vérifiez votre connexion.","Loading… check your connection.","جاري التحميل… تحقق من الاتصال."),15,MUT,false);x.setGravity(Gravity.CENTER);content.addView(x);}
    addCarCards(100);
  }
  String imgFile(String id){
    if(id.equals("peugeot-208"))return "peugeot208.webp";
    if(id.equals("renault-clio"))return "clio.webp";
    if(id.equals("vw-golf"))return "golf.webp";
    return id+".webp";}
  void addCarCards(int max){
    for(int i=0;i<Math.min(max,cars.length());i++){
      try{final JSONObject car=cars.getJSONObject(i);
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(bg(CARD,18,0xFF2A2415));card.setPadding(dp(14),dp(14),dp(14),dp(14));pad(card,16,7,16,7);
        ImageView iv=new ImageView(this);iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
        iv.setLayoutParams(new LinearLayout.LayoutParams(-1,dp(190)));iv.setBackgroundColor(0xFF1C1C1C);
        iv.setContentDescription(car.optString("name"));card.addView(iv);
        loadImage(BASE+"/images/"+imgFile(car.optString("id")),iv);
        TextView n=tv(car.optString("name"),20,TXT,true);pad(n,0,10,0,2);card.addView(n);
        int stock=car.has("stock")?car.optInt("stock",1):1;
        int rem=car.has("remaining")?car.optInt("remaining",stock):stock;
        boolean av=car.has("availableNow")?car.optBoolean("availableNow",true):(car.optBoolean("available",true)&&rem>0);
        int price=car.optInt("price",0);
        TextView p=tv(price>0?price+" MAD / "+L("jour","day","يوم"):L("Tarif sur demande","Price on request","الثمن عند الطلب"),17,GOLD,true);card.addView(p);
        String retour=car.optString("nextReturn","");
        TextView st=tv(av?"✅ "+L("Disponible","Available","متوفرة"):"❌ "+L("Indisponible","Unavailable","غير متوفرة")+(!av&&!retour.isEmpty()&&!retour.equals("null")?" — "+L("retour le ","back on ","الإرجاع في ")+retour:""),14,av?GREEN:RED,true);pad(st,0,4,0,2);card.addView(st);
        card.addView(tv("📦 "+L("Stock","Stock","المخزون")+" : "+stock+" • "+L("Disponible maintenant","Available now","متوفر الآن")+" : "+rem,13,MUT,true));
        card.addView(tv(L("Climatisation • Assurance incluse • Disponible immédiatement à Casablanca et Mohammedia. Livraison par notre convoyeur à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé, service 24/7.","Air conditioning • Insurance included • Available immediately in Casablanca and Mohammedia. Delivery by our driver in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport, 24/7 service.","مكيف • التأمين مشمول • متاحة فوراً في الدار البيضاء والمحمدية. التوصيل بواسطة سائقنا في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا، خدمة 24/7."),13,MUT,false));
        Button b=btn(av?"📅 "+L("Réserver","Book","احجز"):L("Indisponible","Unavailable","غير متوفرة"),av);b.setEnabled(av);
        b.setOnClickListener(v->showBook(car));card.addView(b);
        content.addView(card);
      }catch(Exception e){}
    }
  }
  void showBook(JSONObject preselect){clear();screen="book";
    LinearLayout f=new LinearLayout(this);f.setOrientation(LinearLayout.VERTICAL);f.setPadding(dp(18),dp(20),dp(18),dp(24));
    TextView t=tv(L("Réservation rapide","Quick booking","حجز سريع"),26,TXT,true);t.setGravity(Gravity.CENTER);f.addView(t);
    TextView sub=tv(L("Votre réservation est envoyée directement à notre équipe. Confirmation par notre équipe.","Your booking is sent directly to our team. Confirmation by our team.","حجزك يصل مباشرة إلى الإدارة. التأكيد من فريقنا."),14,MUT,false);
    sub.setGravity(Gravity.CENTER);pad(sub,0,6,0,14);f.addView(sub);
    f.addView(tv(L("Nom complet","Full name","الاسم الكامل"),14,GOLD2,true));
    final EditText nom=input(L("Votre nom","Your name","اسمك"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS);
    nom.setText(profName.isEmpty()?getSharedPreferences("lc",MODE_PRIVATE).getString("profName",""):profName);f.addView(nom);
    f.addView(tv(L("Téléphone","Phone","الهاتف"),14,GOLD2,true));
    final EditText tel=input("06 XX XX XX XX",InputType.TYPE_CLASS_PHONE);
    tel.setText(profPhone.isEmpty()?getSharedPreferences("lc",MODE_PRIVATE).getString("profPhone",""):profPhone);f.addView(tel);
    f.addView(tv(L("Véhicule","Car","السيارة"),14,GOLD2,true));
    final Spinner carSp=new Spinner(this);carSp.setBackground(bg(0xFF0D0D0D,14,0xFF3A3220));carSp.setPadding(dp(12),dp(12),dp(12),dp(12));
    List<String> names=new ArrayList<>();int sel=0;
    for(int i=0;i<cars.length();i++){JSONObject c=cars.optJSONObject(i);if(c==null)continue;
      int stk=c.has("stock")?c.optInt("stock",1):1;int rm=c.has("remaining")?c.optInt("remaining",stk):stk;
      boolean cav=c.has("availableNow")?c.optBoolean("availableNow",true):c.optBoolean("available",true);
      names.add(c.optString("name")+(c.optInt("price",0)>0?" — "+c.optInt("price")+" MAD/"+L("jour","day","يوم"):"")+" • "+L("stock","stock","مخزون")+" "+rm+"/"+stk+(cav?"":" — "+L("Indisponible","Unavailable","غير متوفرة")));
      if(preselect!=null&&c.optString("id").equals(preselect.optString("id")))sel=names.size()-1;}
    if(names.isEmpty())names.add(L("Chargement des véhicules…","Loading cars…","جاري تحميل السيارات…"));
    ArrayAdapter<String> ad=new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,names);carSp.setAdapter(ad);carSp.setSelection(sel);
    pad(carSp,0,6,0,6);f.addView(carSp);
    f.addView(tv(L("Lieu de livraison","Delivery place","مكان التوصيل"),14,GOLD2,true));
    final Spinner lieu=new Spinner(this);lieu.setBackground(bg(0xFF0D0D0D,14,0xFF3A3220));lieu.setPadding(dp(12),dp(12),dp(12),dp(12));
    lieu.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{L("Casablanca","Casablanca","الدار البيضاء"),L("Mohammedia","Mohammedia","المحمدية"),L("Bouznika","Bouznika","بوزنيقة"),L("Aéroport Mohammed V","Mohammed V Airport","مطار محمد الخامس"),L("Aéroport Rabat-Salé","Rabat-Salé Airport","مطار الرباط-سلا")}));
    pad(lieu,0,6,0,6);f.addView(lieu);
    final String[] dates={"",""};
    final Button bd=btn("📅 "+L("Date de départ","Pickup date","تاريخ الاستلام"),false);final Button bf=btn("📅 "+L("Date de retour","Return date","تاريخ الإرجاع"),false);
    final TextView total=tv("",16,GOLD,true);total.setGravity(Gravity.CENTER);
    Runnable upd=()->{try{
      if(!dates[0].isEmpty()&&!dates[1].isEmpty()){
        SimpleDateFormat sdf=new SimpleDateFormat("yyyy-MM-dd",Locale.FRANCE);
        long days=(sdf.parse(dates[1]).getTime()-sdf.parse(dates[0]).getTime())/86400000L;
        JSONObject c=cars.optJSONObject(carSp.getSelectedItemPosition());
        int price=c!=null?c.optInt("price",0):0;
        total.setText(days>0?(L("Durée : ","Duration: ","المدة: ")+days+" "+L("jour(s)","day(s)","يوم")+(price>0?"  •  "+L("Total estimé : ","Estimated total: ","المجموع التقديري: ")+(days*price)+" MAD":"")):"⚠️ "+L("Le retour doit être après le départ","Return must be after pickup","الإرجاع يجب أن يكون بعد الاستلام"));
      }}catch(Exception e){}};
    bd.setOnClickListener(v->pickDate(d->{dates[0]=d;bd.setText("📅 "+L("Départ : ","Pickup: ","الاستلام: ")+d);upd.run();}));
    bf.setOnClickListener(v->pickDate(d->{dates[1]=d;bf.setText("📅 "+L("Retour : ","Return: ","الإرجاع: ")+d);upd.run();}));
    carSp.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
      public void onItemSelected(AdapterView<?> p,View v,int pos,long id){upd.run();}
      public void onNothingSelected(AdapterView<?> p){}});
    f.addView(bd);f.addView(bf);f.addView(total);
    f.addView(tv(L("Heure de départ (optionnel)","Pickup time (optional)","ساعة الاستلام (اختياري)"),14,GOLD2,true));
    final EditText heureDebut=input("10:00",InputType.TYPE_CLASS_TEXT);f.addView(heureDebut);
    f.addView(tv(L("Heure de retour (optionnel)","Return time (optional)","ساعة الإرجاع (اختياري)"),14,GOLD2,true));
    final EditText heureFin=input("10:00",InputType.TYPE_CLASS_TEXT);f.addView(heureFin);
    f.addView(tv(L("N° de vol (optionnel, aéroport)","Flight number (optional, airport)","رقم الرحلة (اختياري، المطار)"),14,GOLD2,true));
    final EditText vol=input("Ex : AT 800",InputType.TYPE_CLASS_TEXT);f.addView(vol);
    f.addView(tv(L("Email (optionnel)","Email (optional)","البريد الإلكتروني (اختياري)"),14,GOLD2,true));
    final EditText email=input("vous@exemple.com",InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);f.addView(email);
    f.addView(tv(L("Entreprise (optionnel)","Company (optional)","الشركة (اختياري)"),14,GOLD2,true));
    final EditText entreprise=input("",InputType.TYPE_CLASS_TEXT);f.addView(entreprise);
    f.addView(tv(L("Message (optionnel)","Message (optional)","رسالة (اختياري)"),14,GOLD2,true));
    final EditText message=input(L("Besoin particulier, plusieurs véhicules, longue durée…","Special need, several cars, long term…","حاجة خاصة، عدة سيارات، مدة طويلة…"),InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);f.addView(message);
    final TextView msg=tv("",15,RED,true);msg.setGravity(Gravity.CENTER);pad(msg,0,8,0,8);f.addView(msg);
    final Button send=btn("✅ "+L("Envoyer ma réservation","Send my booking","أرسل الحجز"),true);f.addView(send);
    send.setOnClickListener(v->{
      String n=nom.getText().toString().trim(), ph=tel.getText().toString().trim();
      JSONObject c=cars.optJSONObject(carSp.getSelectedItemPosition());
      if(n.isEmpty()||ph.replaceAll("\\D","").length()<9||c==null||dates[0].isEmpty()||dates[1].isEmpty()||dates[1].compareTo(dates[0])<=0){
        msg.setTextColor(RED);msg.setText("⚠️ "+L("Vérifiez nom, téléphone et dates (retour après départ).","Check name, phone and dates (return after pickup).","تحقق من الاسم والهاتف والتواريخ."));return;}
      send.setEnabled(false);send.setText(L("Envoi en cours…","Sending…","جاري الإرسال…"));msg.setText("");
      ex.execute(()->{try{
        JSONObject body=new JSONObject();body.put("nom",n);body.put("tel",ph);body.put("voiture",c.optString("id"));
        body.put("lieu",new String[]{"Casablanca","Mohammedia","Bouznika","Aéroport Mohammed V","Aéroport Rabat-Salé"}[Math.max(0,Math.min(4,lieu.getSelectedItemPosition()))]);body.put("debut",dates[0]);body.put("fin",dates[1]);
        body.put("heureDebut",heureDebut.getText().toString().trim());body.put("heureFin",heureFin.getText().toString().trim());
        body.put("vol",vol.getText().toString().trim());body.put("email",email.getText().toString().trim());
        body.put("entreprise",entreprise.getText().toString().trim());body.put("message",message.getText().toString().trim());
        String[] res=http("POST",BASE+"/api/reservations",body.toString());
        JSONObject o=new JSONObject(res[1]);
        h.post(()->{send.setEnabled(true);send.setText("✅ "+L("Envoyer ma réservation","Send my booking","أرسل الحجز"));
          if(res[0].startsWith("2")&&o.optBoolean("ok")){
            String ref=o.optJSONObject("reservation")!=null?o.optJSONObject("reservation").optString("id"):"";
            showConfirm(ref,c.optString("name"),dates[0],dates[1]);
          }else{msg.setTextColor(RED);msg.setText("⚠️ "+o.optString("message",L("Erreur, réessayez.","Error, try again.","خطأ، حاول مرة أخرى.")));}});
      }catch(Exception e){h.post(()->{send.setEnabled(true);send.setText("✅ "+L("Envoyer ma réservation","Send my booking","أرسل الحجز"));
        msg.setTextColor(RED);msg.setText("⚠️ "+L("Pas de connexion, réessayez.","No connection, try again.","لا يوجد اتصال، حاول مرة أخرى."));});}});
    });
    content.addView(f);
  }
  interface DateCb{void on(String d);}
  void pickDate(DateCb cb){Calendar cal=Calendar.getInstance();
    new DatePickerDialog(this,(view,y,m,d)->cb.on(String.format(Locale.FRANCE,"%04d-%02d-%02d",y,m+1,d)),
      cal.get(Calendar.YEAR),cal.get(Calendar.MONTH),cal.get(Calendar.DAY_OF_MONTH)).show();}
  void showConfirm(String ref,String car,String d1,String d2){clear();
    LinearLayout f=new LinearLayout(this);f.setOrientation(LinearLayout.VERTICAL);f.setPadding(dp(22),dp(40),dp(22),dp(24));
    TextView t=tv("✅ "+L("Demande envoyée !","Request sent!","تم إرسال الطلب!"),26,GREEN,true);t.setGravity(Gravity.CENTER);f.addView(t);
    TextView s=tv(L("Référence : ","Reference: ","المرجع: ")+ref+"\n"+car+"\n"+d1+" → "+d2+"\n\n"+L("Notre équipe vous appellera pour confirmer la disponibilité et le tarif.","Our team will call you to confirm availability and price.","سيتصل بك فريقنا لتأكيد التوفر والثمن.")+"\nLEONARDO CAR — 0706747447 / 0674725532",17,TXT,false);
    s.setGravity(Gravity.CENTER);pad(s,0,18,0,18);f.addView(s);
    Button home=btn("🏠 "+L("Retour à l'accueil","Back to home","العودة إلى الرئيسية"),true);home.setOnClickListener(v->go("home"));f.addView(home);
    content.addView(f);fetchCars();
  }

  void showHelp(){clear();
    LinearLayout f=new LinearLayout(this);f.setOrientation(LinearLayout.VERTICAL);f.setPadding(dp(20),dp(22),dp(20),dp(24));
    TextView crown=tv("👑",40,GOLD,true);crown.setGravity(Gravity.CENTER);f.addView(crown);
    TextView brand=tv("LEONARDO CAR",28,TXT,true);brand.setGravity(Gravity.CENTER);pad(brand,0,6,0,2);f.addView(brand);
    TextView sub=tv(L("Aide & informations","Help & information","مساعدة ومعلومات"),15,GOLD,true);sub.setGravity(Gravity.CENTER);pad(sub,0,0,0,16);f.addView(sub);
    LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);
    card.setBackground(bg(CARD,18,0xFFD4AF37));card.setPadding(dp(20),dp(20),dp(20),dp(20));
    String[] paras={
      L("LEONARDO CAR est votre agence de location de voitures premium, disponible immédiatement à Casablanca et Mohammedia, avec livraison par notre convoyeur à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé. Nous mettons la confiance, le confort et la tranquillité au cœur de chaque location : véhicules récents, propres et soigneusement entretenus, assurance incluse et prix par jour affichés en toute transparence, sans mauvaise surprise.",
        "LEONARDO CAR is your premium car rental agency, available immediately in Casablanca and Mohammedia, with delivery by our driver in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport. Trust, comfort and peace of mind are at the heart of every rental: recent, clean and carefully maintained vehicles, insurance included and transparent daily prices, with no unpleasant surprises.",
        "LEONARDO CAR هي وكالتك لكراء السيارات الفاخرة، متاحة فوراً في الدار البيضاء والمحمدية، مع التوصيل بواسطة سائقنا في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا. نضع الثقة والراحة والاطمئنان في قلب كل عملية كراء: سيارات حديثة ونظيفة ومصانة بعناية، التأمين مشمول، وأثمنة يومية واضحة بشفافية تامة، دون أي مفاجآت."),
      L("Que vous arriviez à l'aéroport, que vous soyez en déplacement professionnel ou en séjour à Casablanca, notre convoyeur vous livre votre véhicule à Casablanca, Mohammedia, Bouznika, Aéroport Mohammed V et Aéroport Rabat-Salé, 24h/24 et 7j/7. Réservez en ligne en quelques instants : votre demande nous parvient directement et nous vous appelons personnellement pour confirmer la disponibilité et le tarif avant la remise des clés.",
        "Whether you are landing at the airport, travelling for business or staying in Casablanca, our driver delivers your car in Casablanca, Mohammedia, Bouznika, Mohammed V Airport and Rabat-Salé Airport, 24/7. Book online in moments: your request reaches us directly and we personally call you to confirm availability and price before handing over the keys.",
        "سواء وصلت إلى المطار، أو كنت في رحلة عمل، أو تقيم في الدار البيضاء، سائقنا يسلّمك سيارتك في الدار البيضاء والمحمدية وبوزنيقة ومطار محمد الخامس ومطار الرباط-سلا، على مدار الساعة طوال أيام الأسبوع. احجز عبر الإنترنت في لحظات: يصلنا طلبك مباشرة ونتصل بك شخصياً لتأكيد التوفر والثمن قبل تسليم المفاتيح."),
      L("Avec LEONARDO CAR, vous roulez l'esprit libre, avec un service premium, une réponse rapide et un accompagnement humain du premier appel jusqu'au retour du véhicule. Votre voyage commence ici.",
        "With LEONARDO CAR, you drive with complete peace of mind, with premium service, a fast response and human support from the first call until the car is returned. Your journey starts here.",
        "مع LEONARDO CAR، تسافر ببال مرتاح، مع خدمة فاخرة ورد سريع ومرافقة إنسانية من أول اتصال حتى إرجاع السيارة. رحلتك تبدأ من هنا.")};
    for(String t:paras){TextView x=tv(t,16,TXT,false);x.setLineSpacing(0,1.35f);pad(x,0,6,0,6);card.addView(x);}
    TextView phones=tv("📞 0706747447 · 0674725532\n"+L("Casablanca · Mohammedia · Bouznika · Aéroport Mohammed V · Aéroport Rabat-Salé · Service 24/7","Casablanca · Mohammedia · Bouznika · Mohammed V Airport · Rabat-Salé Airport · 24/7 service","الدار البيضاء · المحمدية · بوزنيقة · مطار محمد الخامس · مطار الرباط-سلا · خدمة 24/7"),15,GOLD2,true);
    phones.setGravity(Gravity.CENTER);pad(phones,0,14,0,4);card.addView(phones);
    f.addView(card);
    f.addView(waBtn("💬 "+L("WhatsApp LEONARDO CAR","WhatsApp LEONARDO CAR","واتساب LEONARDO CAR")));
    Button call=btn("☎ "+L("Appeler LEONARDO CAR","Call LEONARDO CAR","اتصل بـ LEONARDO CAR"),true);
    call.setOnClickListener(v->callChooser());f.addView(call);
    Button priv=btn(L("Politique de confidentialité","Privacy policy","سياسة الخصوصية"),false);
    priv.setOnClickListener(v->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(BASE+"/privacy.html"))));f.addView(priv);
    content.addView(f);
  }
  // network
  String[] http(String method,String url,String body)throws Exception{
    HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
    c.setConnectTimeout(12000);c.setReadTimeout(12000);c.setRequestMethod(method);
    c.setRequestProperty("Accept","application/json");
    if(body!=null){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
      OutputStream os=c.getOutputStream();os.write(body.getBytes("UTF-8"));os.close();}
    int code=c.getResponseCode();
    InputStream in=code<400?c.getInputStream():c.getErrorStream();
    String txt=in!=null?new String(readAll(in),"UTF-8"):"{}";
    return new String[]{String.valueOf(code),txt};}
  byte[] readAll(InputStream in)throws Exception{ByteArrayOutputStream o=new ByteArrayOutputStream();byte[] b=new byte[8192];int n;
    while((n=in.read(b))>0)o.write(b,0,n);return o.toByteArray();}
  void fetchCars(){fetchCars(false);}
  void fetchCars(boolean retried){ex.execute(()->{try{
      String[] r=http("GET",BASE+"/api/cars",null);
      JSONObject o=new JSONObject(r[1]);
      JSONArray nc=o.optJSONArray("cars");JSONArray nb=o.optJSONArray("busy");
      if(nc!=null&&nc.length()>0){cars=nc;busy=nb!=null?nb:new JSONArray();
        getSharedPreferences("lc",MODE_PRIVATE).edit().putString("cars",r[1]).apply();
        h.post(()->{if(screen.equals("home"))showHome();else if(screen.equals("cars"))showCars();});}
    }catch(Exception e){}});}
  void loadCache(){try{String s=getSharedPreferences("lc",MODE_PRIVATE).getString("cars","");
    if(!s.isEmpty()){JSONObject o=new JSONObject(s);cars=o.optJSONArray("cars");busy=o.optJSONArray("busy");
      if(cars==null)cars=new JSONArray();if(busy==null)busy=new JSONArray();}}catch(Exception e){}}
  void loadImage(String url,ImageView iv){
    if(imgCache.containsKey(url)){iv.setImageBitmap(imgCache.get(url));return;}
    ex.execute(()->{try{HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
      c.setConnectTimeout(10000);c.setReadTimeout(10000);
      Bitmap bm=BitmapFactory.decodeStream(c.getInputStream());
      if(bm!=null){imgCache.put(url,bm);h.post(()->iv.setImageBitmap(bm));}
    }catch(Exception e){}});}
}
