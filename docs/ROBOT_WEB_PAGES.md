# Robotning veb sahifalarini Mac'da ochish (Coboπ va baza)

Robotda o'zining ikkita veb sahifasi bor. Ular robot tarmog'ida (192.168.10.x) turadi, Mac esa ofis Wi-Fi'ida
(192.168.0.x). Shuning uchun Mac ularga Thor orqali ssh tunnel bilan ulanadi.

| Mac'da ochiladigan manzil | Nima | Robotdagi asl manzil |
|---|---|---|
| http://localhost:19001/ | Baza (AGV): boshqarish, xarita qilish, "远程监控" | 192.168.10.10:9001 |
| https://localhost:8443/robot-face/jog | Coboπ: qo'llarni o'chirib-yoqish, jog | 192.168.10.90:443 |

## Ishga tushirish

Mac Terminal'ida:

```bash
ssh -f -N lumi-web
```

Keyin yuqoridagi manzillarni brauzerda ochasiz. 8443 sahifasida brauzer sertifikat haqida ogohlantiradi
(kontrollerning o'z sertifikati): "Advanced" → "Proceed" ni bosasiz.

Tekshirish:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:19001/              # 200
curl -sk -o /dev/null -w "%{http_code}\n" https://localhost:8443/robot-face/jog  # 200
```

To'xtatish: `pkill -f "ssh -f -N lumi-web"`.

## Sozlama (~/.ssh/config)

`lumi-web` yozuvi `~/.ssh/config` faylida turadi. Fayl o'chib ketsa, shu yozuvni qayta qo'ying:

```
Host thor
  HostName 192.168.0.250
  User cutshion

Host lumi-web
  HostName 192.168.0.250
  User cutshion
  ExitOnForwardFailure yes
  ServerAliveInterval 30
  LocalForward 19001 192.168.10.10:9001
  LocalForward 19000 192.168.10.10:19000
  LocalForward 9090 192.168.10.10:9090
  LocalForward 8809 192.168.10.10:8809
  LocalForward 8810 192.168.10.10:8810
  LocalForward 8899 192.168.10.10:8899
  LocalForward 8443 192.168.10.90:443
```

Baza sahifasi faqat 19001 bilan to'liq ishlamaydi. U o'zi ochilgan manzilning 9090 portiga websocket (rosbridge)
ochadi, 8809, 8810, 8899 va 19000 portlariga ham murojaat qiladi. Shuning uchun bu portlarning hammasi tunnelda bor.
Coboπ sahifasi faqat o'z manzilini ishlatadi, unga 8443 yetadi.

Uydan (Tailscale orqali) ishlash uchun `ssh -f -N lumi-web-ts` ni ishga tushiring. Bu ham xuddi shu yozuv, faqat
`HostName 100.74.120.24`. Mac'da Tailscale yoqilgan bo'lishi kerak. Bir vaqtda faqat bittasi ishlaydi, chunki
ikkalasi ham bir xil portlarni band qiladi.

## Sahifa ochilmasa

1. `ssh thor true` ishlaydimi? Ishlamasa, xato xabarini o'qing. 2026-12-18 da `~/.ssh/config` faylining ichida
   faqat bitta `cutshion@192.168.0.250` qatori qolgan edi. ssh shu sababli birinchi qatordayoq xato berib,
   hech qanday tunnel ochilmagan. Buzilgan nusxa `~/.ssh/config.broken` nomi bilan saqlangan.
2. Port band bo'lsa (`bind: Address already in use`), eski tunnel hali ishlayapti:
   `lsof -iTCP:19001 -sTCP:LISTEN` buyrug'i bilan tekshiring.
3. Robotning o'zi javob beryaptimi? Thor'dan tekshiring:
   `ssh thor 'curl -s -o /dev/null -w "%{http_code}\n" http://192.168.10.10:9001/; curl -sk -o /dev/null -w "%{http_code}\n" https://192.168.10.90/'`
4. Thor'da `lumi_edu-agv-proxy-1` konteyneri ham bor. U bazaning 9001, 8809 va 9090 portlarini Thor'ning o'ziga
   uzatadi, ya'ni ofis tarmog'idan http://192.168.0.250:9001/ ham ochiladi. Lekin sahifaning 8810, 8899 va 19000
   portlari u yerda yo'q, shuning uchun tunnel to'liqroq ishlaydi.

Bu sahifalar robotni haqiqatan harakatlantiradi (baza, qo'llar). Ularni ochishning o'zi xavfsiz, lekin tugmalarni
robot yonida, atrofni ko'rib turib bosing.
