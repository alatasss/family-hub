from PIL import Image, ImageDraw
import sys, os
OUT = sys.argv[1]
S = 1024; F = 192
# Palet: #FF8B94 #FFAAA5 #FFD3B6 #DCEDC1 #A8E6CF
ROSE=(255,139,148,255); DEEP=(98,190,154,255); BLUSH=(255,211,182,255); PALE=(255,243,239,255)
INK=(43,34,51,255); CHAMP=(220,237,193,255); WHITE=(255,255,255,255)

def tile():
    im = Image.new('RGBA',(S,S),(0,0,0,0)); d = ImageDraw.Draw(im)
    # tanpa latar: ikon transparan
    return im, d

def pie(d, box, start, end, fill): d.pieslice(box, start, end, fill=fill)

def save(im, name):
    im.resize((F,F), Image.LANCZOS).save(os.path.join(OUT, name + '.png'), optimize=True)

# Pra-nikah: dua cincin + segitiga
im,d=tile()
d.ellipse((190,300,610,720), outline=ROSE, width=70)
d.ellipse((414,300,834,720), outline=DEEP, width=70)
d.polygon([(512,150),(590,270),(434,270)], fill=INK)
save(im,'premarital')
# Keuangan: koin setengah lingkaran bertumpuk + persegi
im,d=tile()
d.rectangle((180,560,470,850), fill=INK)
pie(d,(440,360,860,780),180,360,ROSE)
pie(d,(440,500,860,920),180,360,DEEP)
d.ellipse((560,180,740,360), fill=CHAMP)
save(im,'finance')
# Goals: target + bendera segitiga
im,d=tile()
for i,c in enumerate([BLUSH,ROSE,WHITE,DEEP]):
    m=120+i*95; d.ellipse((m,m+60,S-m,S-m+60), fill=c)
d.rectangle((700,150,724,520), fill=INK)
d.polygon([(724,150),(880,215),(724,280)], fill=ROSE)
save(im,'goals')
# Operasional: grid persegi + seperempat lingkaran
im,d=tile()
d.rectangle((190,190,490,490), fill=ROSE)
d.rectangle((534,190,834,490), fill=INK)
pie(d,(190,534,790,1134),270,360,DEEP)
d.ellipse((534,534,834,834), fill=BLUSH)
save(im,'operations')
# Anak: lingkaran besar + kecil + segitiga
im,d=tile()
d.ellipse((170,200,610,640), fill=ROSE)
d.ellipse((600,420,840,660), fill=DEEP)
d.polygon([(220,850),(420,650),(620,850)], fill=INK)
d.polygon([(620,850),(720,700),(820,850)], fill=BLUSH)
save(im,'kids')
# Brankas: setengah lingkaran (gembok) + persegi
im,d=tile()
d.arc((320,160,704,544),180,360, fill=INK, width=70)
d.rectangle((285,380,355,470), fill=INK); d.rectangle((669,380,739,470), fill=INK)
d.rectangle((220,440,804,860), fill=ROSE)
d.ellipse((462,560,562,660), fill=WHITE); d.rectangle((492,620,532,760), fill=WHITE)
save(im,'vault')
# Pernikahan: dua setengah lingkaran membentuk hati + lingkaran kecil
im,d=tile()
pie(d,(180,250,520,590),180,360,ROSE)
pie(d,(504,250,844,590),180,360,DEEP)
d.polygon([(180,420),(844,420),(512,860)], fill=ROSE)
d.polygon([(512,420),(844,420),(512,860)], fill=DEEP)
d.ellipse((462,170,562,270), fill=INK)
save(im,'marriage')
# Kesehatan: plus + lingkaran
im,d=tile()
d.ellipse((560,160,860,460), fill=BLUSH)
d.rectangle((400,250,600,850), fill=ROSE)
d.rectangle((200,450,800,650), fill=DEEP)
save(im,'health')
# Rumah: atap segitiga + persegi + pintu setengah lingkaran
im,d=tile()
d.polygon([(512,150),(870,470),(154,470)], fill=INK)
d.rectangle((230,470,794,860), fill=ROSE)
pie(d,(430,600,594,764),180,360,WHITE); d.rectangle((430,682,594,860), fill=WHITE)
d.ellipse((640,230,740,330), fill=CHAMP)
save(im,'home')
# Ibadah: bulan sabit + titik + garis
im,d=tile()
d.ellipse((200,200,700,700), fill=ROSE)
d.ellipse((340,150,800,610), fill=(0,0,0,0))  # potong jadi sabit
d.ellipse((660,560,780,680), fill=INK)
d.rectangle((200,800,824,850), fill=DEEP)
save(im,'faith')
# Lingkar keluarga: tiga lingkaran
im,d=tile()
d.ellipse((330,170,694,534), fill=ROSE)
d.ellipse((150,480,514,844), fill=DEEP)
d.ellipse((510,480,874,844), fill=BLUSH)
save(im,'circle')
# Planet logo / world: lingkaran + cincin + segitiga
im,d=tile()
d.ellipse((260,260,764,764), fill=ROSE)
d.arc((120,420,904,620), 160, 380, fill=INK, width=40)
d.polygon([(700,180),(800,340),(600,340)], fill=DEEP)
save(im,'world')
print('ok')
