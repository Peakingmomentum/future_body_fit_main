// Answers the app's direct edge-function fetches (AI chat, meal ideas) with
// canned sample responses so the demo never calls a backend or an AI model.
const realFetch = window.fetch.bind(window);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const COACH_REPLIES: { match: RegExp; reply: string }[] = [
  { match: /eat|meal|food|protein|diet|calorie|snack/i, reply: "Great question! For your goal I'd aim for about 170g of protein a day spread over 4 meals. Build each plate as: palm of lean protein, fist of carbs (more on training days), thumb of healthy fat, and two handfuls of vegetables. Prep two proteins on Sunday and you're 80% of the way there." },
  { match: /knee|back|shoulder|hurt|pain|sore/i, reply: "Soreness for 24–48 hours after a new workout is normal. Keep moving with light cardio and mobility work. Sharp or joint pain is different: swap the movement for a pain-free variation and check with a qualified professional before loading it again." },
  { match: /motivat|tired|lazy|skip|give up|hard/i, reply: "You've already logged 7 weeks of training. That's the hard part! On low days, shrink the goal: 10 minutes and the warm-up. Most days, once you start, you'll finish. Progress, not perfection. 💪" },
  { match: /workout|exercise|train|plan|routine|gym/i, reply: "Based on your history you're hitting 4 sessions a week, which is perfect. This week try: Mon Push, Tue Lower Body, Thu Pull, Sat Conditioning. Add 5 lbs or 1 rep to your main lifts when the last set feels like a 7/10." },
  { match: /weight|scale|plateau|lose|fat/i, reply: "You're down about 14 lbs, on pace for week 8. Plateaus of 1–2 weeks are normal as water shifts. Keep protein high, steps above 8k, and judge progress by the 7-day average and your check-in photos, not one weigh-in." },
];
const DEFAULT_REPLY = "I'm your AI fitness buddy. In the full app I answer with your live plan and history. In this demo I reply with sample coaching. Try asking about meals, workouts, motivation or plateaus!";

function sseStream(text: string): Response {
  const words = text.split(/(\s+)/);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for (const w of words) {
        const payload = { choices: [{ delta: { content: w } }] };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        await new Promise((r) => setTimeout(r, 18));
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

const MEAL_BANK: Record<string, { name: string; ingredients: string[]; split: [number, number, number] }[]> = {
  breakfast: [
    { name: 'Protein Oats with Berries', ingredients: ['Rolled oats', 'Whey protein', 'Blueberries', 'Almond milk', 'Chia seeds'], split: [0.3, 0.5, 0.2] },
    { name: 'Veggie Egg Scramble & Toast', ingredients: ['Eggs', 'Egg whites', 'Spinach', 'Peppers', 'Whole-grain toast'], split: [0.35, 0.35, 0.3] },
  ],
  lunch: [
    { name: 'Chicken Quinoa Power Bowl', ingredients: ['Grilled chicken', 'Quinoa', 'Black beans', 'Corn salsa', 'Avocado'], split: [0.35, 0.45, 0.2] },
    { name: 'Turkey Hummus Wrap', ingredients: ['Sliced turkey', 'Whole-wheat wrap', 'Hummus', 'Cucumber', 'Mixed greens'], split: [0.35, 0.4, 0.25] },
  ],
  dinner: [
    { name: 'Lemon Herb Salmon & Rice', ingredients: ['Salmon fillet', 'Jasmine rice', 'Asparagus', 'Lemon', 'Olive oil'], split: [0.35, 0.4, 0.25] },
    { name: 'Lean Beef Stir-Fry', ingredients: ['Sirloin strips', 'Broccoli', 'Snap peas', 'Brown rice', 'Low-sodium soy sauce'], split: [0.35, 0.45, 0.2] },
  ],
  snack: [
    { name: 'Greek Yogurt Parfait', ingredients: ['Greek yogurt', 'Granola', 'Honey', 'Strawberries'], split: [0.4, 0.45, 0.15] },
    { name: 'Apple & Almond Butter', ingredients: ['Apple', 'Almond butter', 'Cinnamon'], split: [0.1, 0.55, 0.35] },
  ],
};
const MEAL_SHARE: Record<string, number> = { breakfast: 0.25, lunch: 0.3, dinner: 0.32, snack: 0.13 };
let mealRotation = 0;

function buildMeal(type: string, dailyCalories: number) {
  const options = MEAL_BANK[type];
  const m = options[mealRotation++ % options.length];
  const calories = Math.round(dailyCalories * MEAL_SHARE[type]);
  return {
    type,
    name: m.name,
    calories,
    protein: Math.round((calories * m.split[0]) / 4),
    carbs: Math.round((calories * m.split[1]) / 4),
    fat: Math.round((calories * m.split[2]) / 9),
    ingredients: m.ingredients,
  };
}

async function readBody(init?: RequestInit): Promise<any> {
  try { return init?.body ? JSON.parse(String(init.body)) : {}; } catch { return {}; }
}

export function installDemoFetch() {
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const isBackend = url.includes('/functions/v1/') || url.includes('supabase.co') || url.includes('/rest/v1/') || url.includes('/auth/v1/');
    if (!isBackend) return realFetch(input as any, init);

    const body = await readBody(init);
    await new Promise((r) => setTimeout(r, 700));

    if (url.includes('/functions/v1/fitness-buddy')) {
      const last = [...(body.messages ?? [])].reverse().find((m: any) => m.role === 'user')?.content ?? '';
      const hit = COACH_REPLIES.find((c) => c.match.test(last));
      return sseStream(hit ? hit.reply : DEFAULT_REPLY);
    }
    if (url.includes('/functions/v1/generate-meals')) {
      const daily = Number(body.dailyCalories) || 2000;
      const types = body.regenerateMealType ? [body.regenerateMealType] : ['breakfast', 'lunch', 'dinner', 'snack'];
      return json({ meals: types.map((t: string) => buildMeal(t, daily)), demo: true });
    }
    return json({ demo: true, message: 'Demo — nothing was sent.' });
  };
}
