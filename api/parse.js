// صيغة الشيت: A القاعة، B الوقت، C الكلية، D الطلاب، E العدد، F وما بعده المراقبين
export function parse(book) {
  const shifts = []
  book.eachSheet((ws) => {
    ws.eachRow((row) => {
      const cell = (i) => String(row.getCell(i).text || '').trim()
      if (!/\d{1,2}:\d{2}/.test(cell(2))) return
      const people = []
      for (let i = 6; i <= 13; i++)
        for (const line of cell(i).split('\n')) {
          const text = line.trim()
          if (text.length < 3) continue
          const lead = /\s+م$/.test(text) // "م" = مسؤول
          people.push({ name: text.replace(/\s+م$/, ''), lead })
        }
      for (const p of people)
        shifts.push({ day: ws.name, time: cell(2), hall: cell(1), college: cell(3), ...p,
          mates: people.filter((x) => x !== p).map((x) => x.name) })
    })
  })
  return shifts
}
