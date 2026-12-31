// Exercises, workouts and progression rules
const tempo = (pause, half) => [
  { n: 'Standard tempo', d: 'About 2 seconds down, 2 seconds up.', t: 4 },
  { n: '3-second lowering', d: 'Count a slow 1-2-3 on the way down, then lift normally.', t: 5 },
  { n: 'Slow + 2-second pause', d: `3 seconds down, plus a full 2-second pause ${pause}.`, t: 7 },
  { n: 'One-and-a-half reps', d: `${half} That is one rep.`, t: 8 }];
const HALF = 'Lower all the way, come halfway up, lower again, then come all the way up.';
const PULL = 'Pull all the way up, lower halfway, pull up again, then lower fully.';

// g group · w start weight · c dumbbells used · uni logged per side · lo/hi range · u unit
const EX = {
  split: { n: 'Bulgarian split squat', g: 'Legs', m: 'Quads, glutes', w: 20, c: 2, uni: 1, lo: 8, hi: 12, st: tempo('at the bottom', HALF),
    how: ['Stand a long step in front of the bench, dumbbells at your sides, and rest the top of your back foot on the pad.', 'Lower straight down until your front thigh is about level with the floor.', 'Drive through the whole front foot to stand. Finish one side, then switch.'],
    watch: 'Front heel lifting means your front foot is too close to the bench.', easy: 'Keep both feet on the floor, or hold no weight.' },
  bench: { n: 'Dumbbell bench press', g: 'Push', m: 'Chest, triceps, front shoulders', w: 30, s: 1, c: 2, lo: 8, hi: 15, st: tempo('just above your chest', HALF),
    how: ['Lie on the flat bench, feet planted, shoulder blades pulled back and down.', 'Lower the dumbbells beside your chest with elbows about 45 degrees from your body.', 'Press up until your arms are straight, without letting the shoulders roll forward.'],
    watch: 'Elbows flared straight out to the sides can irritate the shoulders.', easy: 'Use a lighter pair, or the standard tempo.' },
  row: { n: 'One-arm row', g: 'Pull', m: 'Upper back, lats, biceps', w: 30, s: 1, c: 1, uni: 1, lo: 8, hi: 12, st: tempo('at the top, elbow high', PULL),
    how: ['Brace one hand on the bench, hinge at the hips and set your back flat.', 'Let the dumbbell hang, then pull your elbow back toward your hip.', 'Lower under control until the arm is long. Finish one side, then switch.'],
    watch: 'Twisting your torso to heave the weight up. Keep your chest facing the floor.', easy: 'Use a lighter dumbbell and pause less.' },
  lateral: { n: 'Lateral raise', g: 'Push', m: 'Side shoulders', w: 10, c: 2, lo: 12, hi: 20, st: tempo('at shoulder height', PULL),
    how: ['Stand tall, dumbbells at your sides, with a slight bend in the elbows.', 'Raise your arms out to the sides until your hands reach shoulder height.', 'Lower slowly. Do not let the weights drop.'],
    watch: 'Swinging or shrugging. If you need momentum, go lighter.', easy: 'Raise one arm at a time.' },
  deadbug: { n: 'Dead bug', g: 'Core', m: 'Deep abs', w: 0, c: 0, uni: 1, lo: 6, hi: 12, st: [
      { n: 'Legs only', d: 'Keep both arms up and extend one leg at a time.', t: 4 }, { n: 'Opposite arm and leg', d: 'Extend the opposite arm and leg together.', t: 4 }, { n: 'Full exhale, 3-second hold', d: 'Hold each extension for 3 seconds while breathing out completely.', t: 6 }], s: 1,
    how: ['Lie on the mat with arms straight up and knees bent above your hips.', 'Press your lower back gently into the floor and keep it there.', 'Slowly reach one arm overhead and the opposite leg long, just off the floor. Return and switch.'],
    watch: 'Lower back arching off the mat. Shorten the reach if it does.', easy: 'Move only the legs, tapping a heel to the floor.' },
  triceps: { n: 'Seated triceps extension', g: 'Push', m: 'Triceps', w: 20, c: 1, lo: 10, hi: 18, st: tempo('with elbows fully bent', HALF),
    how: ['Set the bench flat and sit tall near one end, feet planted. Hold one dumbbell overhead by its top end, with both hands.', 'Keep your elbows pointing forward and lower the weight behind your head.', 'Straighten your arms without flaring your elbows or arching your back.', 'Bring the dumbbell down to your lap before you stand up.'],
    watch: 'Ribs popping up and lower back arching. Squeeze your glutes.', easy: 'Use a lighter dumbbell. Or lie on the flat bench with a light dumbbell in each hand and bend your elbows to lower them beside your head.' },
  slrdl: { n: 'Single-leg Romanian deadlift', g: 'Legs', m: 'Hamstrings, glutes, balance', w: 20, c: 2, uni: 1, lo: 8, hi: 12, st: tempo('at the bottom', HALF),
    how: ['Stand on one leg with a soft knee, dumbbells in front of your thigh.', 'Push your hips back and let the other leg rise behind you as your chest lowers.', 'Stop when your hamstring is tight, then squeeze the glute to stand. Finish one side, then switch.'],
    watch: 'Hip opening to the side. Keep both hip bones facing the floor.', easy: 'Keep the back toes on the floor, as in the B-stance version.' },
  press: { n: 'Seated shoulder press', g: 'Push', m: 'Shoulders, triceps', w: 25, c: 2, lo: 8, hi: 15, st: tempo('at ear height', HALF),
    how: ['Set the bench nearly upright, sit tall and hold the dumbbells just above your shoulders.', 'Press up until your arms are straight, close to your ears.', 'Lower to about ear height, keeping forearms vertical.'],
    watch: 'Lower back arching away from the pad. Brace your abs first. Stay seated for this one under a low ceiling.', easy: 'Press one arm at a time, or go lighter.' },
  chestrow: { n: 'Chest-supported row', g: 'Pull', m: 'Upper back, rear shoulders', w: 25, c: 2, lo: 10, hi: 15, st: tempo('at the top', PULL),
    how: ['Set the bench to about 45 degrees and lie face down with your chest on the pad.', 'Let your arms hang, then row both elbows back toward your hips.', 'Squeeze your shoulder blades together, then lower fully.'],
    watch: 'Chest lifting off the pad. If it does, the weight is too heavy.', easy: 'Go lighter and hold the squeeze for a second.' },
  curl: { n: 'Biceps curl', g: 'Pull', m: 'Biceps', w: 20, c: 2, lo: 8, hi: 15, st: tempo('halfway down', PULL),
    how: ['Stand tall with dumbbells at your sides, palms forward.', 'Curl the weights up while your elbows stay next to your ribs.', 'Lower until your arms are straight.'],
    watch: 'Leaning back or letting elbows drift forward.', easy: 'Alternate arms.' },
  sideplank: { n: 'Side plank', g: 'Core', m: 'Obliques, hips', w: 0, c: 0, uni: 1, u: 'sec', lo: 20, hi: 45, st: [
      { n: 'From the knees', d: 'Bend your knees and support yourself on the lower knee.', t: 1 }, { n: 'Full side plank', d: 'Legs straight, feet stacked.', t: 1 }, { n: 'Top leg raised', d: 'Hold your top leg hip-width above the lower one.', t: 1 }], s: 1,
    how: ['Lie on your side with your elbow directly under your shoulder.', 'Lift your hips until your body makes a straight line.', 'Breathe steadily and hold. Then switch sides.'],
    watch: 'Hips sagging or rolling backward.', easy: 'Support yourself on your knees instead of your feet.' },
  calf: { n: 'Single-leg calf raise', g: 'Legs', m: 'Calves', w: 20, c: 1, uni: 1, lo: 10, hi: 18, st: tempo('at the top', PULL),
    how: ['Stand on one foot, a dumbbell on that side, and touch a wall for balance.', 'Rise as high as you can onto the ball of your foot.', 'Lower slowly until the heel touches. Finish one side, then switch.'],
    watch: 'Bouncing. Pause briefly at the top of each rep.', easy: 'Use both feet, or hold no weight.' },
  lunge: { n: 'Reverse lunge', g: 'Legs', m: 'Glutes, quads', w: 20, c: 2, uni: 1, lo: 8, hi: 12, st: tempo('at the bottom', HALF),
    how: ['Stand tall, dumbbells at your sides.', 'Step one foot back and lower until the back knee nearly touches the mat.', 'Push through the front foot to return. Finish one side, then switch.'],
    watch: 'Pushing off the back foot. Let the front leg do the work.', easy: 'Hold no weight, or touch a wall.' },
  incline: { n: 'Incline press', g: 'Push', m: 'Upper chest, shoulders', w: 25, c: 2, lo: 8, hi: 15, st: tempo('just above your chest', HALF),
    how: ['Set the bench to about 30 degrees and plant your feet.', 'Lower the dumbbells to the sides of your upper chest.', 'Press up and slightly together until your arms are straight.'],
    watch: 'Too steep a bench turns this into a shoulder press.', easy: 'Go lighter or lower the incline.' },
  slbridge: { n: 'Single-leg glute bridge', g: 'Legs', m: 'Glutes, hamstrings', w: 25, c: 1, uni: 1, lo: 10, hi: 15, st: tempo('at the top', PULL),
    how: ['Lie on the mat, one foot flat on the floor and the other leg lifted. Rest a dumbbell on the hip of your working leg and hold it there.', 'Drive through your heel until your shoulders, hips and knee line up.', 'Squeeze the glute, then lower until your hips just touch the mat. Finish one side, then switch.'],
    watch: 'One hip dropping, or your lower back arching at the top. If your hamstring cramps, bring your heel closer.', easy: 'Hold no weight, or keep both feet on the floor.' },
  // Retired: out of the program, kept so earlier logs still show
  thrust: { old: 1, n: 'Single-leg hip thrust', g: 'Legs', m: 'Glutes, hamstrings', w: 25, c: 1, uni: 1, lo: 8, hi: 12, st: tempo('at the top', PULL),
    how: ['Put the bench against a wall so it cannot slide. Rest your upper back on its edge, dumbbell on your hip.', 'Lift one foot, then drive through the other heel until your hips are level with your shoulders.', 'Lower your hips toward the mat. Finish one side, then switch.'],
    watch: 'Arching the lower back at the top. Tuck your chin and ribs.', easy: 'Keep both feet on the floor.' },
  pullover: { n: 'Dumbbell pullover', g: 'Pull', m: 'Lats, chest', w: 25, c: 1, lo: 10, hi: 15, st: tempo('in the stretch overhead', HALF),
    how: ['Lie on the flat bench and hold one dumbbell over your chest with both palms under the top end.', 'With elbows slightly bent, lower it in an arc behind your head until you feel a stretch.', 'Pull it back over your chest along the same arc.'],
    watch: 'Ribs flaring as the weight goes back. Keep your abs braced.', easy: 'Use a lighter weight and a shorter range.' },
  reardelt: { n: 'Rear-shoulder fly', g: 'Pull', m: 'Rear shoulders, upper back', w: 10, c: 2, lo: 12, hi: 20, st: tempo('with arms wide', PULL),
    how: ['Hinge at the hips until your chest faces the floor. Let your arms hang. The diagram shows you from the front.', 'With soft elbows, raise your arms out to the sides.', 'Lower slowly without rocking your body.'],
    watch: 'Turning it into a row. Keep the arms long.', easy: 'Support your chest on the incline bench.' },
  crunch: { n: 'Reverse crunch', g: 'Core', m: 'Lower abs', w: 0, c: 0, lo: 8, hi: 18, st: [
      { n: 'Standard', d: 'Smooth and controlled.', t: 4 }, { n: '4-second lowering', d: 'Take 4 full seconds to lower your hips.', t: 6 }, { n: 'On a slight incline', d: 'Lie on the bench at a low incline, head at the high end, and hold the pad behind your head.', t: 5 }],
    how: ['Lie on the mat with knees bent above your hips, arms by your sides.', 'Curl your hips off the floor and bring your knees toward your chest.', 'Lower one vertebra at a time, without letting your lower back arch.'],
    watch: 'Swinging your legs for momentum.', easy: 'Make the movement smaller.' },
  squat: { n: 'Dumbbell front squat', g: 'Legs', m: 'Quads, glutes', w: 30, s: 1, c: 2, lo: 10, hi: 20, st: tempo('at the bottom', HALF),
    how: ['Stand with feet shoulder-width apart, one end of each dumbbell resting on your shoulders.', 'Sit down between your hips, keeping elbows up and chest tall.', 'Go as deep as you can with flat heels, then stand.'],
    watch: 'Heels lifting or chest dropping forward.', easy: 'Hold one dumbbell at your chest and squat to the bench.' },
  pushup: { n: 'Deep push-up', g: 'Push', m: 'Chest, triceps, core', w: 0, c: 0, lo: 8, hi: 20, st: [
      { n: 'Hands on the bench', d: 'Put the bench against a wall and place your hands on the pad.', t: 4 }, { n: 'Hands on dumbbells', d: 'Grip two flat-sided dumbbells on the floor for extra depth.', t: 4 }, { n: 'Dumbbells, 3-second lowering', d: 'Same position, lowering for a slow count of 3.', t: 5 }, { n: 'Feet on the bench', d: 'Hands on dumbbells, feet on the pad. Put the bench against a wall.', t: 5 }], s: 1,
    how: ['Grip two dumbbells on the mat, shoulder-width apart, and step back to a straight plank.', 'Lower until your chest is level with or just below your hands.', 'Press up, keeping your body in one line.'],
    watch: 'Round dumbbells can roll. Use them only if they have flat sides; otherwise put your hands on the floor.', easy: 'Put your hands on the bench.' },
  brdl: { n: 'B-stance Romanian deadlift', g: 'Legs', m: 'Hamstrings, glutes', w: 30, c: 2, uni: 1, lo: 8, hi: 12, st: tempo('at the bottom', HALF),
    how: ['Stand with most of your weight on your front foot and the other toes a half-step back for balance.', 'Push your hips back, sliding the dumbbells down the front thigh.', 'Stop when the hamstring is tight, then drive the hips forward. Finish one side, then switch.'],
    watch: 'Rounding your back to reach lower. Range comes from the hips.', easy: 'Use an even two-leg stance.' },
  march: { n: 'Suitcase march', g: 'Core', m: 'Obliques, grip, hips', w: 30, c: 1, uni: 1, u: 'sec', lo: 30, hi: 60, st: [
      { n: 'Slow march', d: 'Lift one knee at a time, about one per second.', t: 1 }, { n: '2-second knee hold', d: 'Hold every knee at hip height for 2 seconds.', t: 1 }],
    how: ['Stand tall with one heavy dumbbell at your side, other hand free.', 'March in place, lifting each knee to hip height.', 'Do not lean toward or away from the weight. Switch hands halfway.'],
    watch: 'Tilting sideways as you lift a knee.', easy: 'Hold still instead of marching.' }
};

// side: both means do each side separately
const FLOW = {
  catcow: { n: 'Cat-cow', g: 'Warm-up', m: 'Spine', sec: 40, how: ['Start on hands and knees.', 'Breathe in as your belly drops and your chest lifts.', 'Breathe out as you round your back toward the ceiling. Keep moving slowly.'], watch: 'Move with your breath rather than forcing the range.' },
  bridge: { n: 'Glute bridge', g: 'Warm-up', m: 'Glutes, hips', sec: 40, how: ['Lie on your back, knees bent, feet flat.', 'Squeeze your glutes and lift your hips until shoulders, hips and knees line up.', 'Pause for a second, then lower.'], watch: 'Push through your heels, not your toes.' },
  wgs: { n: 'Lunge with rotation', g: 'Warm-up', m: 'Hips, upper back', sec: 30, uni: 1, how: ['Step into a long lunge with both hands on the mat inside your front foot.', 'Reach one arm up to the ceiling and follow it with your eyes.', 'Bring the hand down and repeat slowly.'], watch: 'Keep the back leg active and the hips low.' },
  reach: { n: 'Squat to reach', g: 'Warm-up', m: 'Hips, ankles, shoulders', sec: 40, how: ['Stand with feet shoulder-width apart.', 'Sit into a comfortable squat while raising your arms overhead.', 'Lower your arms to your sides, then stand up. Go a little deeper each time.'], watch: 'Keep your heels on the floor. Under a low ceiling, raise your arms only while you are down in the squat.' },
  hipflexor: { n: 'Half-kneeling hip flexor stretch', g: 'Stretch', m: 'Front of hip', sec: 30, uni: 1, how: ['Kneel on one knee with the other foot in front.', 'Squeeze the glute of the kneeling leg and shift gently forward.', 'Reach that side\u2019s arm overhead to deepen the stretch.'], watch: 'Keep your ribs down instead of arching your back.' },
  hamstring: { n: 'Hamstring stretch on bench', g: 'Stretch', m: 'Hamstrings', sec: 30, uni: 1, how: ['Put one heel on the bench with that knee almost straight.', 'Hinge forward from your hips with a long back.', 'Stop at a firm, comfortable stretch and breathe.'], watch: 'Put the bench against a wall so it cannot slide.' },
  chest: { n: 'Clasped-hands chest opener', g: 'Stretch', m: 'Chest, front shoulders', sec: 30, how: ['Stand tall and clasp your hands behind your back.', 'Straighten your arms and draw your shoulder blades together.', 'Lift your hands away from you until you feel your chest open.'], watch: 'Hold a towel between your hands if you cannot clasp them.' },
  child: { n: 'Child\u2019s pose', g: 'Stretch', m: 'Back, lats, hips', sec: 40, how: ['Start on hands and knees.', 'Sit your hips back toward your heels and slide your hands forward.', 'Let your forehead rest near the mat and breathe into your back.'], watch: 'Widen your knees if your hips feel pinched.' },
  figure4: { n: 'Figure-four stretch', g: 'Stretch', m: 'Glutes, outer hip', sec: 30, uni: 1, how: ['Lie on your back and cross one ankle over the opposite thigh.', 'Clasp your hands behind the uncrossed thigh.', 'Pull it gently toward your chest.'], watch: 'Keep your head and shoulders relaxed on the mat.' },
  latbench: { n: 'Bench lat stretch', g: 'Stretch', m: 'Lats, upper back', sec: 40, how: ['Kneel facing the bench and rest your hands or forearms on the pad.', 'Move your hips back and let your chest sink toward the floor.', 'Breathe out and let your head drop between your arms.'], watch: 'Ease off if you feel a pinch at the top of the shoulder.' },
  calfstretch: { n: 'Wall calf stretch', g: 'Stretch', m: 'Calves', sec: 30, uni: 1, how: ['Stand facing a wall with your hands on it, one foot well behind the other.', 'Keep the back knee straight and heel down.', 'Lean forward by bending the front knee.'], watch: 'Point the back foot straight ahead.' },
  quad: { n: 'Standing quad stretch', g: 'Stretch', m: 'Quads', sec: 30, uni: 1, how: ['Stand on one leg with a hand on the wall.', 'Hold your other ankle behind you.', 'Bring your knees together and press your hips gently forward.'], watch: 'Use a towel around the ankle if it is hard to reach.' },
  needle: { n: 'Thread the needle', g: 'Stretch', m: 'Upper back, shoulders', sec: 30, uni: 1, how: ['Start on hands and knees and reach one arm to the ceiling.', 'Slide that arm under your chest, palm up.', 'Rest on that shoulder and breathe into your upper back.'], watch: 'Keep your hips over your knees.' }
};

const WARM = ['catcow', 'bridge', 'wgs', 'reach'];
const DAYS = {
  A: { n: 'Split squat and bench', pairs: [['split', 'bench', 3], ['row', 'lateral', 3], ['deadbug', 'triceps', 2]], cool: ['hipflexor', 'quad', 'chest', 'child'] },
  B: { n: 'Hinge and overhead', pairs: [['slrdl', 'press', 3], ['chestrow', 'curl', 3], ['sideplank', 'calf', 2]], cool: ['hamstring', 'figure4', 'latbench'] },
  C: { n: 'Lunge and incline', pairs: [['lunge', 'incline', 3], ['slbridge', 'pullover', 3], ['reardelt', 'crunch', 2]], cool: ['hipflexor', 'figure4', 'chest', 'needle'] },
  D: { n: 'Squat and push-up', pairs: [['squat', 'pushup', 3], ['brdl', 'row', 3], ['curl', 'march', 2]], cool: ['hamstring', 'quad', 'calfstretch', 'child'] }
};
const MOBILITY = ['catcow', 'wgs', 'hipflexor', 'hamstring', 'figure4', 'quad', 'calfstretch', 'latbench', 'needle', 'chest', 'child'];
const OWNED = [2.5, 5, 10, 15, 20, 25, 30];
const EXTRA = [35, 40, 45, 50, 55, 60];
const ORDER = ['A', 'B', 'C', 'D'];

// What to do next time, worked out from the last time you did the exercise.
function nextFor(id, sessions, weights) {
  const e = EX[id], top = e.st.length - 1, mid = { w: e.w, s: e.s || 0 };
  const past = sessions.filter(x => x.ended && !x.easy && x.ex?.[id] && x.ex[id].reps.some(r => r > 0)).sort((a, b) => b.started - a.started)[0];
  if (!past) return { ...mid, goal: e.lo, why: 'Starting guess. Adjust the weight so you finish with 1 to 3 good reps left.', first: true };
  const { w, s } = past.ex[id], reps = past.ex[id].reps.filter(r => r > 0), min = Math.min(...reps);
  const heavier = e.c ? weights.filter(x => x > w).sort((a, b) => a - b)[0] : undefined;
  const lighter = e.c ? weights.filter(x => x < w).sort((a, b) => b - a)[0] : undefined;
  if (min >= e.hi && reps.length >= 2) {
    if (heavier) return { w: heavier, s: 0, goal: e.lo, up: true, why: `You hit ${e.hi} on every set, so go up to ${heavier} lb.` };
    if (s < top) return { w, s: s + 1, goal: e.lo, up: true, why: `You hit ${e.hi} on every set, so move to the next level.` };
    return { w, s, goal: min + 1, why: 'You are at the hardest level. Keep adding reps, or add heavier dumbbells.' };
  }
  if (reps.filter(r => r < e.lo).length > reps.length / 2) {
    if (s > 0) return { w, s: s - 1, goal: e.lo, why: 'Most sets fell short last time, so drop back one level.' };
    if (lighter) return { w: lighter, s, goal: e.lo, why: `Most sets fell short last time, so use ${lighter} lb.` };
  }
  return { w, s, goal: Math.min(e.hi, Math.max(e.lo, min + (e.u ? 5 : 1))), why: `Last time: ${reps.join(', ')}. Add to your lowest set.` };
}

const strength = sessions => sessions.filter(s => s.ended && DAYS[s.day]);
function nextDay(sessions) {
  const last = strength(sessions).sort((a, b) => b.started - a.started)[0];
  return last ? ORDER[(ORDER.indexOf(last.day) + 1) % 4] : 'A';
}
const flowSecs = ids => ids.reduce((t, i) => t + 10 + FLOW[i].sec + (FLOW[i].uni ? 5 + FLOW[i].sec : 0), 0);
function minutes(day, sessions, weights, easy) {
  let t = flowSecs(WARM) + flowSecs(DAYS[day].cool);
  for (const [a, b, n] of DAYS[day].pairs) {
    const one = id => { const e = EX[id], r = nextFor(id, sessions, weights); return r.goal * e.st[r.s].t * (e.uni ? 2 : 1); };
    t += (easy ? 2 : n) * (one(a) + 15 + one(b) + 60) + 30;
  }
  return Math.round(t / 60);
}

if (typeof module !== 'undefined') module.exports = { EX, FLOW, DAYS, WARM, MOBILITY, OWNED, nextFor, nextDay, minutes, flowSecs };
