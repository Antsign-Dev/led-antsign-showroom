/* =====================================================================
   แก้ตัวเลขและข้อมูลทั้งหมดที่ไฟล์นี้ไฟล์เดียว
   ค่าที่คำนวณได้ (รอบ/วัน, บาท/ครั้ง, eyeballs) จะเปลี่ยนตามเอง
   ===================================================================== */
window.DECK = {

  screen: {
    widthM: 13.44, heightM: 7.68,      // พื้นที่เม็ดไฟจริง (ห้ามใช้ 208 / 143.77 / 112 ตร.ม.)
    pxW: 2688, pxH: 1536,
    cols: 14, rows: 8,                 // โมดูล 96 x 96 ซม.
    hoursPerDay: 10,
    brands: 60
  },

  roads: [                             // กรมทางหลวง ปี 2564 (AADT ตลอดสายทาง)
    { name: "ถ.กาญจนาภิเษก (ทล.9)",   cars: 159569, rank: 5 },
    { name: "ถ.รัตนาธิเบศร์ (ทล.302)", cars: 123686, rank: 10 }
  ],

  eyeballs: {                          // ประมาณการ ไม่ใช่ค่าที่วัดหน้าจอจริง
    carsPerDay: 159569,
    seeShare: 0.10,                    // สัดส่วนที่หันเห็นจอ (สมมติฐาน)
    peoplePerCar: 1,
    viewDistanceM: 200,                // ระยะมองเห็นจอ (รอวัดจริง)
    speeds: [60, 30, 10]               // กม./ชม. : รถไหล / หนาแน่น / รถติด
  },

  airtime: { spotSec: 15, loopSec: 900, minutesPerHour: 1, daysPerMonth: 30 },

  video: { w: 1920, h: 1080, lengths: [15, 30], minMbps: 15, maxWords: 5, minTextPx: 140 },

  price: {
    full: 45000,
    promo: 25000,
    vat: ""                            // ใส่ "รวม VAT แล้ว" หรือ "ยังไม่รวม VAT" แล้วจะขึ้นใต้ราคา
  },

  contact: {
    phone: "081-497-4004",
    line: "",                          // ใส่ LINE ID เช่น "@antsign" แล้วปุ่ม LINE จะขึ้นเอง
    map: "https://maps.app.goo.gl/niu72Fw6PD12vFeB8"
  },

  media: {
    clips: [],                         // คลิปผลงานจริง เช่น ["assets/clips/work1.mp4", "assets/clips/work2.mp4"]
    coverClip: "assets/clips/cover-led.mp4",   // คลิปที่เล่นบนจอในหน้าเปิด
    works: [                           // ผลงานที่เล่นบนจอในหน้าทำเล (ภาพแนะนำ 1120 x 640)
      { name: "The Coffee Club",  src: "assets/works/coffee-club.jpg" },
      { name: "Beautrium, Yves Rocher", src: "assets/works/beautrium.jpg" },
      { name: "Potato Corner",    src: "assets/works/potato-corner.jpg" },
      { name: "GAGA",             src: "assets/works/gaga.jpg" },
      { name: "Bonchon",          src: "assets/works/bonchon.jpg" },
      { name: "Rip Curl",         src: "assets/works/rip-curl.jpg" },
      { name: "The Steak & More", src: "assets/works/steak-and-more.jpg" },
      { name: "Starbucks",        src: "assets/works/starbucks.jpg" }
    ],
    workSec: 2.6,                      // โชว์ผลงานละกี่วินาที
    music: "",                         // เพลงประกอบของคุณ เช่น "assets/music.mp3" (ว่าง = เพลงสังเคราะห์ในตัว)
    musicVolume: 0.15,                 // 0 ถึง 1 (0 = ไม่มีเพลง)
    video: {                           // วิดีโอพื้นหลังแต่ละหน้า (ว่าง = ใช้ภาพ/กราฟิกเดิม)
      cover: "", size: "", place: "", eye: "", loop: "", book: ""
    }
  },

  autoplaySec: 14                      // เล่นอัตโนมัติ หน้าละกี่วินาที
};
