// Public demo build. This branch never talks to a backend: every Supabase,
// AI, storage and payment call is answered in the browser with sample data.
export const IS_DEMO = true;

export const DEMO_USER_ID = '00000000-0000-4000-8000-00000000d3e0';
export const DEMO_ORG_ID = '00000000-0000-0000-0000-00000000f17b';
export const DEMO_EMAIL = 'jordan.sample@example.com';

export const demoImage = (name: string) => `/demo/figure-${name}.svg`;
