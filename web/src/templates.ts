export type Template = { id: string; emoji: string; title: string; blurb: string; name: string; greeting: string; content: string };
export const templates: Template[] = [
  { id: 'support', emoji: '🛍️', title: 'Shop support', blurb: 'Answer delivery, returns and payment questions.', name: 'Shop Support', greeting: 'Hi! Ask me about orders, delivery or returns.',
    content: `Shop name: [Your shop]\nOpening hours: Monday to Saturday, 10am to 7pm. Closed on Sunday.\nDelivery: Free delivery above Rs 999. Usual delivery time is 3 to 5 working days.\nReturns: You can return unused items within 7 days with the bill.\nPayments: UPI, cards and cash on delivery.\nContact: [your phone or email]` },
  { id: 'cafe', emoji: '☕', title: 'Cafe or restaurant', blurb: 'Share your menu, timings and location.', name: 'Cafe Menu', greeting: 'Welcome! Ask me about our menu, prices or timings.',
    content: `Cafe name: [Your cafe]\nTimings: Every day, 8am to 11pm.\nMenu: Masala chai Rs 30. Cold coffee Rs 90. Veg sandwich Rs 80. Pasta Rs 150. Brownie Rs 70.\nVegetarian: Everything on the menu is vegetarian.\nAddress: [Your address]\nBooking: Call [your phone] to book a table for 4 or more people.` },
  { id: 'study', emoji: '📚', title: 'Study buddy', blurb: 'Turn class notes into a chatbot students can ask.', name: 'Study Buddy', greeting: "Hi! Ask me anything from today's notes.",
    content: `Subject: [Your subject]\nChapter: [Chapter name]\nPaste your notes here. For example: Photosynthesis is how plants make food using sunlight, water and carbon dioxide. It happens in the chloroplasts. The products are glucose and oxygen.\nExam date: [date]\nImportant topics: [list them]` },
  { id: 'event', emoji: '🎉', title: 'Event guide', blurb: 'Schedule, venue and FAQs for guests.', name: 'Event Guide', greeting: 'Hello! Ask me about the schedule, venue or parking.',
    content: `Event: [Event name]\nDate: [date]\nVenue: [address and map link]\nSchedule: 5pm welcome, 6pm program, 8pm dinner.\nParking: Free parking is available behind the venue.\nDress code: [dress code]\nHost contact: [name and phone]` },
  { id: 'me', emoji: '👤', title: 'About me', blurb: 'A personal assistant that answers about you or your work.', name: 'Ask Me', greeting: 'Hi! Ask me about my work, skills or projects.',
    content: `Name: [Your name]\nWork: [What you do]\nSkills: [List your skills]\nProjects: [Project 1 and what it does]. [Project 2 and what it does].\nAvailability: Open for freelance work from [month].\nContact: [email or phone]` },
];
