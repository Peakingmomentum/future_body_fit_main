// Invented sample data for the public demo. No real members, trainers or gyms.
import workoutsData from '@/data/workouts.json';
import { DEMO_USER_ID, DEMO_ORG_ID, DEMO_EMAIL, demoImage } from './config';

type Row = Record<string, any>;

const DAY = 24 * 60 * 60 * 1000;
const iso = (d: Date) => d.toISOString();
const dateOnly = (d: Date) => d.toISOString().split('T')[0];
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

interface CuratedWorkout {
  id: string;
  title: string;
  type: string;
  equipment: string;
  level: string;
  goal: string;
  duration: number;
  intensity: string;
  coachNote: string;
  closingNote?: string;
  sections: { name: string; tag: string; exercises: { name: string; sets: string; reps: string; rest: string; note?: string }[] }[];
}

export const curatedWorkouts = (workoutsData as { workouts: CuratedWorkout[] }).workouts;

const MUSCLES: Record<string, string[]> = {
  squat: ['quads', 'glutes'], lunge: ['quads', 'glutes'], deadlift: ['hamstrings', 'glutes', 'lower back'],
  press: ['shoulders', 'triceps'], bench: ['chest', 'triceps'], 'push-up': ['chest', 'triceps'], row: ['back', 'biceps'],
  curl: ['biceps'], plank: ['core'], crunch: ['core'], twist: ['core'], carry: ['grip', 'core'], jump: ['legs', 'power'],
  sprint: ['legs', 'conditioning'], stretch: ['mobility'], pull: ['back', 'biceps'], bridge: ['glutes'], swing: ['hips', 'glutes'],
};
const musclesFor = (name: string) => {
  const n = name.toLowerCase();
  for (const k of Object.keys(MUSCLES)) if (n.includes(k)) return MUSCLES[k];
  return ['full body'];
};

// Exercise library built from the curated workout catalogue.
const exerciseMap = new Map<string, Row>();
curatedWorkouts.forEach((w) =>
  w.sections.forEach((s) =>
    s.exercises.forEach((e) => {
      if (exerciseMap.has(e.name)) return;
      const id = `ex-${String(exerciseMap.size + 1).padStart(3, '0')}`;
      exerciseMap.set(e.name, {
        id,
        name: e.name,
        description: e.note ?? '',
        target_muscles: musclesFor(e.name),
        equipment: w.equipment,
        difficulty: w.intensity === 'High' ? 'advanced' : w.intensity === 'Low' ? 'beginner' : 'intermediate',
        external_video_url: null,
        video_url: null,
        media_url: null,
        video_status: null,
        video_source: null,
        source: 'base',
        org_id: DEMO_ORG_ID,
      });
    }),
  ),
);
export const demoExercises = [...exerciseMap.values()];

export const toGeneratedWorkout = (w: CuratedWorkout) => ({
  name: w.title,
  duration: `${w.duration} min`,
  calories: `${Math.round(w.duration * 7)}-${Math.round(w.duration * 9)}`,
  exercises: w.sections.flatMap((s) =>
    s.exercises.map((e) => ({
      name: e.name,
      sets: parseInt(e.sets) || 1,
      reps: e.reps,
      rest: e.rest,
      description: e.note ?? '',
      targetMuscles: musclesFor(e.name),
      tips: e.note ? [e.note] : [],
    })),
  ),
});

export const demoOrg = {
  id: DEMO_ORG_ID,
  slug: 'future-body',
  name: 'Future Body Fit',
  plan: 'pro',
  is_stock: false,
  branding: {
    app_name: 'Future Body Fit',
    tagline: 'See your future body before you build it.',
    brand_voice: 'Encouraging, direct and practical.',
    phrases: ['Consistency beats intensity', '1% better daily', 'Fuel the work'],
    support_email: 'support@example.com',
  },
};

function buildSeed(): Record<string, Row[]> {
  const programStart = daysAgo(55);

  const profile: Row = {
    id: DEMO_USER_ID,
    user_id: DEMO_USER_ID,
    org_id: DEMO_ORG_ID,
    email: DEMO_EMAIL,
    full_name: 'Jordan Sample',
    age: 34,
    gender: 'unspecified',
    height: 70,
    current_weight: 212,
    goal_weight: 185,
    goal_type: 'weight_loss',
    fitness_level: 'intermediate',
    avatar_url: null,
    before_photo_url: demoImage('day1'),
    original_photo_url: demoImage('day1'),
    face_photo_url: null,
    transformation_photo_url: demoImage('week12'),
    has_seen_transformation: true,
    pace_mode_enabled: true,
    program_start_date: dateOnly(programStart),
    program_duration_weeks: 12,
    is_subscribed: true,
    subscription_plan: 'monthly',
    subscription_status: 'active',
    stripe_customer_id: null,
    referred_by_org_id: null,
    created_at: iso(programStart),
    updated_at: iso(daysAgo(1)),
  };

  // Other (invented) members of the sample gym, used for trainer counts only.
  const otherMembers = ['Riley Moss', 'Casey Lin', 'Morgan Diaz', 'Taylor Brooks', 'Avery Quinn', 'Sam Patel', 'Drew Hollis', 'Jamie Ortiz', 'Kai Bennett', 'Reese Carter', 'Quinn Harper']
    .map((full_name, i) => ({
      id: `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`,
      user_id: `00000000-0000-4000-8000-0000000001${String(i).padStart(2, '0')}`,
      org_id: DEMO_ORG_ID,
      full_name,
      email: null,
      created_at: iso(daysAgo(20 + i * 3)),
    }));

  // Workout history: 4 sessions a week for the last ~8 weeks, nothing yet today.
  const rotation = ['wb-001', 'wb-002', 'wb-014', 'wb-005', 'wb-015', 'wb-006', 'wb-008', 'wb-013', 'wb-016', 'wb-011'];
  const workoutLogs: Row[] = [];
  const pattern = [1, 2, 4, 6]; // days back within each week
  let r = 0;
  for (let week = 0; week < 8; week++) {
    for (const d of pattern) {
      const back = week * 7 + d;
      if (week === 7 && d > 4) continue;
      const w = curatedWorkouts.find((x) => x.id === rotation[r % rotation.length])!;
      r++;
      const when = daysAgo(back);
      workoutLogs.push({
        id: `wl-${back}`,
        user_id: DEMO_USER_ID,
        workout_date: dateOnly(when),
        exercises: toGeneratedWorkout(w),
        completed: !(week === 3 && d === 4), // one skipped session
        duration_minutes: w.duration,
        notes: null,
        created_at: iso(when),
      });
    }
  }

  // Nutrition: today partly logged, plus the past two weeks.
  const mealSets = [
    [
      { type: 'breakfast', name: 'Greek yogurt, berries & granola', calories: 380, protein: 28, carbs: 46, fat: 9 },
      { type: 'lunch', name: 'Grilled chicken burrito bowl', calories: 620, protein: 48, carbs: 62, fat: 18 },
      { type: 'snack', name: 'Protein shake & banana', calories: 290, protein: 30, carbs: 34, fat: 4 },
    ],
    [
      { type: 'breakfast', name: 'Egg white omelet with spinach & toast', calories: 340, protein: 32, carbs: 30, fat: 8 },
      { type: 'lunch', name: 'Turkey & avocado wrap', calories: 540, protein: 38, carbs: 44, fat: 22 },
      { type: 'dinner', name: 'Salmon, rice & roasted broccoli', calories: 640, protein: 44, carbs: 58, fat: 22 },
      { type: 'snack', name: 'Apple & almond butter', calories: 260, protein: 7, carbs: 28, fat: 15 },
    ],
    [
      { type: 'breakfast', name: 'Overnight oats with whey', calories: 420, protein: 32, carbs: 54, fat: 9 },
      { type: 'lunch', name: 'Lean beef stir-fry', calories: 590, protein: 45, carbs: 52, fat: 19 },
      { type: 'dinner', name: 'Chicken fajitas with peppers', calories: 610, protein: 47, carbs: 50, fat: 21 },
    ],
  ];
  const totals = (meals: Row[]) => meals.reduce(
    (a, m) => ({ c: a.c + m.calories, p: a.p + m.protein, cb: a.cb + m.carbs, f: a.f + m.fat }),
    { c: 0, p: 0, cb: 0, f: 0 },
  );
  const nutritionLogs: Row[] = [];
  for (let back = 0; back < 14; back++) {
    const meals = (back === 0 ? mealSets[0].slice(0, 2) : mealSets[back % mealSets.length]).map((m, i) => ({ ...m, id: `meal-${back}-${i}` }));
    const t = totals(meals);
    nutritionLogs.push({
      id: `nl-${back}`,
      user_id: DEMO_USER_ID,
      log_date: dateOnly(daysAgo(back)),
      meals,
      total_calories: t.c,
      total_protein: t.p,
      total_carbs: t.cb,
      total_fats: t.f,
      notes: null,
      created_at: iso(daysAgo(back)),
    });
  }

  const progressPhotos: Row[] = [
    { back: 1, img: 'week8', w: 198, n: 'Week 8 check-in — belt down a notch.' },
    { back: 14, img: 'week6', w: 202, n: 'Week 6 — energy way up.' },
    { back: 28, img: 'week4', w: 205, n: 'Week 4 check-in.' },
    { back: 42, img: 'week2', w: 209, n: 'Week 2.' },
  ].map((p, i) => ({
    id: `pp-${i}`,
    user_id: DEMO_USER_ID,
    photo_url: demoImage(p.img),
    photo_date: dateOnly(daysAgo(p.back)),
    notes: p.n,
    weight_at_time: p.w,
    created_at: iso(daysAgo(p.back)),
  }));

  const weeks = [1, 2, 4, 6, 8, 10, 12];
  const paceMilestones: Row[] = weeks.map((wk) => {
    const target = Math.round((212 - (27 / 12) * wk) * 10) / 10;
    const generated = wk <= 6;
    return {
      id: `pm-${wk}`,
      user_id: DEMO_USER_ID,
      program_start_date: dateOnly(programStart),
      week_number: wk,
      target_weight: target,
      ai_image_url: generated ? demoImage(wk === 1 ? 'week2' : `week${wk}`) : null,
      status: generated ? 'generated' : 'pending',
      created_at: iso(programStart),
      generated_at: generated ? iso(new Date(programStart.getTime() + wk * 7 * DAY)) : null,
    };
  });

  const buddy: Row[] = [
    { role: 'user', content: 'What should I eat before an early morning lift?' },
    { role: 'assistant', content: 'Keep it light and quick to digest: a banana with a spoon of peanut butter, or a small bowl of oats about 45–60 minutes before. Have water right away, and get 30–40g of protein after the session.' },
    { role: 'user', content: 'My knees feel tight on squat day. Any tips?' },
    { role: 'assistant', content: 'Spend 5 minutes on hip circles, goblet-squat holds and calf stretches first. Try a slightly wider stance with toes turned out, and keep depth where you stay pain-free. If it is sharp pain rather than tightness, swap to box squats and check with a professional.' },
  ].map((m, i) => ({
    id: `fb-${i}`,
    user_id: DEMO_USER_ID,
    role: m.role,
    content: m.content,
    personality: 'balanced',
    created_at: iso(new Date(Date.now() - (5 - i) * 60 * 60 * 1000 - 2 * DAY)),
  }));

  const feed: Row[] = [
    { body: '📌 Welcome to the Future Body Fit community! Post your weekly check-in every Sunday and tag a training partner.', pinned: true, back: 30 },
    { body: 'New 4-week Push / Pull program just dropped in the Workout Library. Start with Push Day on Monday. 💪', pinned: false, back: 2 },
    { body: 'Live Q&A on meal prep this Thursday at 7pm — bring your questions.', pinned: false, back: 4, link: 'https://example.com/live' },
    { body: 'Shout-out to everyone who hit 4 sessions last week. Consistency beats intensity!', pinned: false, back: 7 },
  ].map((p, i) => ({
    id: `post-${i}`,
    org_id: DEMO_ORG_ID,
    author_id: DEMO_USER_ID,
    body: p.body,
    pinned: p.pinned,
    external_link: (p as any).link ?? null,
    created_at: iso(daysAgo(p.back)),
  }));

  const customWorkouts: Row[] = [
    { id: 'cw-1', title: 'Saturday Bootcamp Circuit', description: '8 stations × 45s on / 15s off, 3 rounds. Bring a towel.' },
    { id: 'cw-2', title: 'Lunch-Break Express (20 min)', description: 'Dumbbell complex + core finisher for busy days.' },
  ].map((w) => ({ ...w, org_id: DEMO_ORG_ID, created_at: iso(daysAgo(10)) }));

  const mealPlans: Row[] = [
    { title: 'Lean Cut — 1,900 kcal', calories: 1900, description: 'High protein, moderate carbs around training.' },
    { title: 'Maintenance — 2,400 kcal', calories: 2400, description: 'Balanced macros for steady energy.' },
    { title: 'Plant-Forward Week', calories: 2100, description: 'Tofu, legumes and grains; 140g protein daily.' },
  ].map((m, i) => ({ id: `mp-${i}`, org_id: DEMO_ORG_ID, ...m, created_at: iso(daysAgo(12 + i)) }));

  const affiliateLinks: Row[] = [
    { code: 'SUMMER25', label: 'Summer challenge', signup_count: 18 },
    { code: 'FRIEND10', label: 'Member referrals', signup_count: 7 },
  ].map((l, i) => ({ id: `al-${i}`, org_id: DEMO_ORG_ID, is_active: true, ...l, created_at: iso(daysAgo(40 - i * 10)) }));

  const payouts: Row[] = [
    { s: 60, e: 31, users: 9, gross: 26910, status: 'paid' },
    { s: 30, e: 1, users: 14, gross: 41860, status: 'pending' },
  ].map((p, i) => ({
    id: `po-${i}`,
    org_id: DEMO_ORG_ID,
    period_start: dateOnly(daysAgo(p.s)),
    period_end: dateOnly(daysAgo(p.e)),
    referred_user_count: p.users,
    gross_mrr_cents: p.gross,
    commission_cents: Math.round(p.gross * 0.4),
    status: p.status,
  }));

  return {
    profiles: [profile, ...otherMembers],
    user_roles: [{ id: 'role-1', user_id: DEMO_USER_ID, role: 'user' }],
    org_members: [{ id: 'om-1', user_id: DEMO_USER_ID, org_id: DEMO_ORG_ID, role: 'owner' }],
    organizations: [demoOrg],
    workout_logs: workoutLogs,
    nutrition_logs: nutritionLogs,
    progress_photos: progressPhotos,
    pace_milestones: paceMilestones,
    fitness_buddy_messages: buddy,
    org_feed_posts: feed,
    post_reactions: [],
    custom_workouts: customWorkouts,
    custom_meal_plans: mealPlans,
    workout_of_the_day: [{ id: 'wod-1', org_id: DEMO_ORG_ID, day: dateOnly(new Date()), workout_id: 'cw-1', workout_source: 'custom', note: 'Partner up and push the pace!' }],
    exercises: demoExercises,
    effective_exercise_library: demoExercises,
    exercise_overrides: [],
    affiliate_links: affiliateLinks,
    affiliate_payouts: payouts,
    weight_logs: [],
  };
}

export const createSeed = buildSeed;
