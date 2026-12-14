# CIRCUIT DETECTIVE — Beyond the Voltage

**[Play Circuit Detective](https://popupxfept.github.io/circuit-detective/)** · [Download the offline game](https://popupxfept.github.io/circuit-detective/Circuit-Detective.html) · [Release checks](https://github.com/PopupxFept/circuit-detective/actions/runs/49221917061)

**Same voltage. Different reality.**

*Can you discover what is inside a circuit without seeing it?*

Turn two voltage readings into an investigation. Test a prediction, rule out circuits with measurements, and find the point where even a perfect meter cannot tell two designs apart.

**Reference build RC1 · 14 December 2026** — Seven cases and a free lab. This AI-developed prototype is for students to test and rebuild. This public playtest has not been submitted to the competition.

**[เริ่มที่คู่มือทีม 3 คน](TEAM_HANDOFF.md)** · [ผลตรวจ RC1](VALIDATION.md) · [งานที่นักเรียนทำจริง](HUMAN_CONTRIBUTIONS.md)

For a fresh, local observation session, use Settings → Start timed playtest. Download the report before exiting or refreshing. The timer excludes hidden tabs, reports and sandbox. See [the release guide](RELEASE.md) for the local CSV analysis tool and browser tests.

## Play and develop

Open the standalone Circuit-Detective.html in a browser, or use Node 24 with npm ci followed by npm run dev. Use npm run lint, npm test, npm run build and npm run test:e2e to check a production build. The browser tests use installed Chrome by default. A build creates dist/index.html and dist/Circuit-Detective.html.

[คู่มือเปิดเล่น พัฒนา และเตรียมเผยแพร่](RELEASE.md) · [สถานะล่าสุด](PROGRESS.md)

## เริ่มประชุมทีมจากสามไฟล์นี้

1. [งานนักเรียนก่อน Phase 1](TASKS.md) แบ่งงานลงมือทำคนละ 75 นาทีและประชุมอีก 45 นาที
2. [PRD](PRD.md) เลือกสิ่งที่ต้องพิสูจน์ในบท 0–1 และสิ่งที่ต้องพร้อมสำหรับส่ง
3. [กติกา](RULES.md) ตรวจสิทธิ์ อายุ สื่อ AI วิธีส่ง และเวลาปิดรับในบัญชีของทีม

กำหนดสิ้นสุดที่ประกาศคือ 20 ม.ค. 2027 เสนอให้ทีมส่งภายใน 17 ม.ค. เวลา 18.00 น. ไทย ยังไม่ทราบเวลาและเขตเวลาปิดรับอย่างเป็นทางการ

## แผนที่เอกสาร

| ถ้าต้องการ | เปิดอ่าน |
|---|---|
| ดูความต่างจากกิจกรรมกล่องดำที่มีมาก่อน | [งานวิจัยและงานอ้างอิง](RESEARCH.md) |
| เห็นการเล่นทั้งเจ็ดบทและคดีสำคัญ | [เส้นทางผู้เล่น](JOURNEY.md) |
| ตรวจสมการ ผลตัวอย่างและข้อจำกัดมิเตอร์ | [แบบจำลองฟิสิกส์](PHYSICS.md) |
| เข้าใจโครงสร้างข้อมูลและขอบเขตแต่ละส่วน | [สถาปัตยกรรม](ARCHITECTURE.md) |
| ร่างหน้าจอและวางเงื่อนไขการเข้าถึง | [แนวทางออกแบบ](DESIGN_SYSTEM.md) |
| ตรวจระยะเวลา กำลังคน และความเสี่ยง | [แผนงาน](ROADMAP.md) |
| ตรวจผลคำนวณ กรณีทดสอบ และเกณฑ์ 100 คะแนน | [แผนคุณภาพ](VALIDATION.md) |
| ทำงานต่อจากรอบนี้ | [สถานะ](PROGRESS.md) · [การตัดสินใจ](DECISIONS.md) · [คู่มือผู้ช่วย](AGENTS.md) |
| แยกชิ้นงานของนักเรียนและการช่วยเหลือจาก AI | [สมุดผลงาน](HUMAN_CONTRIBUTIONS.md) |

เอกสารวางแผนเป็นบันทึก Phase 0 ส่วนต้นแบบอ้างอิงพัฒนาต่อด้วย AI ตามคำสั่งรอบถัดมา งานของนักเรียนใน TASKS.md ยังไม่ได้รับการยืนยัน ให้ตรวจที่มา สิทธิ์สื่อ การมีส่วนร่วม และผลทดลองจริงก่อนพิจารณาเผยแพร่
