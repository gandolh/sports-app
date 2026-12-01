import type { CardioProtocol, Ladder, Rung } from "./types.ts";
import type { Pattern, Range } from "@sports-app/shared/types.ts";

export const SESSIONS_PER_RUNG_ROTATING = 14;
export const SESSIONS_PER_RUNG_DAILY = 42;

const REPS_5_12: Range = { min: 5, max: 12 };

const SEC_20_60: Range = { min: 20, max: 60 };
const SEC_15_45: Range = { min: 15, max: 45 };
const SEC_20_45: Range = { min: 20, max: 45 };
const SEC_10_30: Range = { min: 10, max: 30 };

const SEC_30_90: Range = { min: 30, max: 90 };

export const RUNG_ID_PATTERN = /^(?:push|squat|hinge|core|pull)-\d{2}[a-z]?-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const POSTURAL_NOTICE =
  "Postural work, not pulling strength. With no bar or anchor, horizontal pulling " +
  "cannot be trained at home — this slot builds the upper back and shoulder-blade " +
  "control that sitting takes away. The gap is real and this app does not pretend " +
  "otherwise.";

const PUSH_RUNGS: readonly Rung[] = [
  {
    id: "push-01-wall",
    name: "Wall push-up",
    figureId: "push",
    modifier: { elevation: "hands" },
    cues: [
      "Stand facing a wall two of your own foot-lengths back, feet hip-width, and place your hands flat on the wall at chest height, a little wider than your shoulders. Squeeze your glutes so you are one straight line from heel to head.",
      "Bend your elbows and let your chest travel in until it is a hand's width from the wall, then push until your elbows are straight. Chest close to the wall is the rep — a short push does not count.",
      "Steady tempo: about one second in, one second out, and no pause at either end. This rung has no tempo modifier. Step your feet further back to make it harder, closer to make it easier.",
    ],
    stopRule:
      "Stop the set the moment your hips sag or your lower back arches, even if your arms still feel fresh — that is failure of the plank, which is half of a push-up.",
  },
  {
    id: "push-02-knees-short-lever",
    name: "Knee push-up, knees under your hips",
    figureId: "push",
    cues: [
      "On the floor: hands flat under your shoulders, knees down directly beneath your hips so your thighs are nearly vertical, one straight line from knee to head with no bend at the hip.",
      "Lower until your chest is a fist deep off the floor, then press back to straight elbows. Chest to a fist off the floor is the rep.",
      "Steady tempo, about one second down and one second up, with no pause at the bottom. Rung 1 had you upright against a wall; here you are on the floor, but with your knees tucked in close so your arms carry less of you than they will on rung 3.",
    ],
    stopRule:
      "Stop the set when your hips sag toward the floor, your back arches, or your chest stops reaching a fist off the floor.",
  },
  {
    id: "push-03-knees",
    name: "Knee push-up, knees set back",
    figureId: "push",
    cues: [
      "On the floor: hands under your shoulders, knees down about a foot behind your hips, one straight line from knee to head with no bend at the hip.",
      "Lower until your chest is a fist deep off the floor, then press back to straight elbows.",
      "Steady tempo, no pause at the bottom. Rung 2 kept your knees tucked beneath your hips; sliding them a foot further back lengthens the lever, so your arms now carry more of you.",
    ],
    stopRule:
      "Stop the set when your hips sag toward the floor, your back arches, or your chest stops reaching a fist off the floor. Do not finish a set on half-reps.",
  },
  {
    id: "push-03a-3s-down-knee-press",
    name: "Slow-lowering push-up, press up from your knees",
    figureId: "push",
    modifier: { eccentricSeconds: 3 },
    cues: [
      "Start at the top of a full push-up: hands on the floor under your shoulders, legs straight, feet hip-width. Squeeze your glutes so you are one straight line from heels to head.",
      "Lower your whole body slowly, counting three full seconds on the way down, until your chest is a fist off the floor. Then put your knees down, press up to straight arms, and lift your knees to start the next rep.",
      "Rung 3 lowered you from your knees. Here you lower from your toes, like a full push-up. Lowering is easier than pushing, so you can do this half first. The press up stays on your knees at normal speed, about one second. There is no pause at the bottom.",
    ],
    stopRule:
      "Stop the set when you can no longer stretch the lowering to three seconds, or when your hips sag before your knees touch down.",
  },
  {
    id: "push-04-full",
    name: "Full push-up",
    figureId: "push",
    cues: [
      "Hands on the floor under your shoulders, legs straight and feet hip-width, glutes and quads switched on so you are one line from heel to head.",
      "Lower until your chest is a fist deep off the floor, then press to straight elbows, keeping your elbows tracking back at about 45° rather than flared out to the sides.",
      "Steady tempo, roughly one second down and one second up, with no pause at the bottom. Rung 3a let you put your knees down to press. Now your knees stay off the floor for the whole rep.",
    ],
    stopRule:
      "Stop the set when your hips sag, your head pokes forward ahead of your hands, or your chest stops reaching a fist off the floor.",
  },
  {
    id: "push-05-full-3s-down",
    name: "Full push-up, 3-second lowering",
    figureId: "push",
    modifier: { eccentricSeconds: 3 },
    cues: [
      "Same full push-up setup as rung 4: hands under your shoulders, legs straight, one line from heel to head.",
      'Count three full seconds on the way down only — "three, two, one" from straight arms to chest a fist off the floor. Then press back up at normal speed, about one second.',
      "There is no hold at the bottom. The instant your chest reaches its lowest point you reverse and press. The bottom is a turnaround, not a pause.",
    ],
    stopRule:
      "Stop the set as soon as the descent stops being smooth. If the last few inches become a drop rather than a lower, that rep was your last.",
  },
  {
    id: "push-06-full-3s-down-2s-bottom-hold",
    name: "Full push-up, 3-second lowering + 2-second hold at the bottom",
    figureId: "push",
    modifier: { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "bottom" },
    cues: [
      "Full push-up setup as in rung 5 — hands under your shoulders, legs straight, one line from heel to head — and the same three-second lowering count.",
      "At the bottom, stop and hold completely still for two seconds — chest a fist off the floor, elbows at 45°, body still one straight line — then press up at normal speed.",
      "That hold is the only difference from rung 5: rung 5 turns around instantly at the bottom, this rung stops and waits there for a count of two. If you are not holding still and counting, you are doing rung 5.",
    ],
    stopRule:
      "Stop the set when you can no longer hold the bottom still for the full two seconds without your hips dropping or your chest settling onto the floor.",
  },
  {
    id: "push-08-diamond-hands",
    name: "Diamond push-up",
    figureId: "push",
    cues: [
      "Full push-up on the floor with your hands together under your chest, index fingers and thumbs touching to make a diamond. Feet hip-width, one line from heel to head.",
      "Lower until your chest touches your hands, then press to straight elbows, keeping your elbows brushing close to your ribs instead of flaring wide — that is what shifts the work onto your triceps.",
      "Steady tempo, one second down, one second up, no bottom hold. Rung 6's three-second lowering and two-second bottom hold are both dropped here — the narrow hands are this rung's difficulty, so do not carry its clock over.",
    ],
    stopRule:
      "Stop the set when your elbows start flaring out or your chest no longer reaches your hands. Wrists complaining is also a stop, not something to push through.",
  },
  {
    id: "push-09-archer",
    name: "Archer push-up",
    figureId: "push",
    modifier: { unilateral: true },
    safetyCritical: true,
    cues: [
      "Safety check first: only start this rung if you can hold the bottom of a full push-up still for two seconds. If you cannot, stay on rung 8 — failing an archer twists your trunk over a wide, straight, loaded arm, which is a shoulder injury rather than a missed rep. Then set your hands much wider than shoulder-width, palms flat, fingers turned slightly outward.",
      "Bend one arm and lower your chest toward that hand while the other arm stays nearly straight and slides out wide, carrying only a little weight. Press back up with the bending arm; the chest still travels to a fist off the floor on the working side.",
      "Steady tempo, no bottom hold, and alternate sides every rep — each side counts as one rep, so if the target is an odd number, start the next set on the other side.",
    ],
    stopRule:
      "Stop the set when the straight arm starts bending to help, when your hips rotate to face the working hand, or when your chest stops reaching down to the working side.",
  },
];

const SQUAT_RUNGS: readonly Rung[] = [
  {
    id: "squat-01-assisted",
    name: "Assisted squat, fingertips on a wall",
    figureId: "squat",
    cues: [
      "Stand facing a wall about a forearm's length away, feet hip-width, toes turned slightly out, with your fingertips resting flat on the wall at chest height.",
      "Sit down and back until the tops of your thighs are parallel with the floor, then stand up fully and squeeze your glutes at the top. Knees track over your toes; heels stay glued down.",
      "Steady tempo — about one second down, one second up, no pause at the bottom. The fingertips are there to stop you tipping backward, never to take your weight.",
    ],
    stopRule:
      "Stop the set when your heels lift, your knees cave inward, or your hands go from steadying you to pressing hard into the wall to haul you up.",
  },
  {
    id: "squat-02-bodyweight",
    name: "Bodyweight squat",
    figureId: "squat",
    cues: [
      "Feet hip-width, toes turned slightly out, arms reaching straight forward at chest height as a counterweight. Nothing to hold on to now.",
      "Sit down and back until the tops of your thighs are parallel with the floor, then stand all the way up and squeeze your glutes. Chest stays up, heels stay down.",
      "Steady tempo: about one second down, one second up, moving continuously with no pause at the bottom.",
    ],
    stopRule:
      "Stop the set when your heels lift, your knees fall inward, or you stop reaching parallel — a shallower squat is a different exercise, not a harder one.",
  },
  {
    id: "squat-03-3s-down",
    name: "Squat, 3-second lowering",
    figureId: "squat",
    modifier: { eccentricSeconds: 3 },
    cues: [
      "Same stance as rung 2: feet hip-width, toes slightly out, arms forward as a counterweight.",
      'Count three full seconds on the way down only — "three, two, one" from standing to thighs parallel — then stand back up at normal speed, about one second.',
      "Do not hold at the bottom. The moment your thighs reach parallel you reverse and stand. The bottom is a turnaround, not a hold, and that is the entire difference between this rung and rung 4.",
    ],
    stopRule:
      "Stop the set when the descent stops being smooth: if you sink or drop through the last few inches instead of lowering, that rep was your last.",
  },
  {
    id: "squat-04-3s-down-2s-bottom-hold",
    name: "Squat, 3-second lowering + 2-second hold at the bottom",
    figureId: "squat",
    modifier: { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "bottom" },
    cues: [
      "Same stance as rung 3 — feet hip-width, toes slightly out, arms forward — and the same three-second lowering count from standing to thighs parallel.",
      "At the bottom, stop and hold still for two seconds: thighs parallel, chest up, weight in the middle of your feet, still breathing. Nothing moves during the hold. Only then stand up, at normal speed.",
      "Rung 3 turns around instantly at parallel; this rung stops and waits there for a count of two. If you are not counting a still two-second hold at the bottom, you are doing rung 3.",
    ],
    stopRule:
      "Stop the set when you cannot hold the bottom still — heels lifting, lower back rounding, or bouncing to get out of the hole all mean the set is over.",
  },
  {
    id: "squat-05-heels-elevated",
    name: "Heels-elevated squat, deeper range",
    figureId: "squat",
    modifier: { eccentricSeconds: 3, pauseSeconds: 2, pauseAt: "bottom", elevation: "heels" },
    cues: [
      "Put your heels on a 2–4 cm book with the balls of your feet on the floor. Stance unchanged: hip-width, toes slightly out.",
      "Now spend the extra range you just bought: descend past parallel until the backs of your thighs come close to your calves, then stand all the way up. Depth is what this rung adds — the elevation exists to let you sit lower, so go lower.",
      "Keep rung 4's clock exactly: three seconds down, two seconds held still at the very bottom, then stand at normal speed. Same tempo as rung 4, deeper hole.",
    ],
    stopRule:
      "Stop the set when your lower back rounds at the bottom, when your knees ache instead of your thighs working, or when you can no longer reach the deeper position.",
  },
  {
    id: "squat-05a-split-hand-on-wall",
    name: "Split squat, one hand on a wall",
    figureId: "squat",
    modifier: { unilateral: true },
    cues: [
      "Stand side-on to a wall and rest one hand flat on it at shoulder height. Step one foot a long stride forward with the back heel lifted, feet in line with your hips.",
      "Lower straight down until your back knee is an inch off the floor and your front thigh is parallel, then drive up through the front foot. Keep your torso upright. The hand steadies you. It does not push you up.",
      "Back to a steady tempo: one second down, one second up, no hold at the bottom. Do not carry rung 5's three-second count or two-second hold over. The split stance is the new work. Do all reps on one leg, then switch. The target is reps per leg.",
    ],
    stopRule:
      "Stop the set when you start pushing on the wall to stand up, when your front knee drifts inside your foot, or when your torso tips forward to help.",
  },
  {
    id: "squat-06-split",
    name: "Split squat",
    figureId: "squat",
    modifier: { unilateral: true },
    cues: [
      "Step one foot a long stride forward with the back heel lifted, feet in line with your hips. Fingertips on a wall for balance if you need them.",
      "Lower straight down until your back knee is an inch off the floor and your front thigh is parallel, then drive up through the front foot. Torso stays upright — you are going down, not lunging forward.",
      "Same split squat and steady tempo as rung 5a: one second down, one second up, no bottom hold. The change is that your hand leaves the wall, so your legs balance you as well as lift you. Do all reps on one leg, then switch. The target is reps per leg.",
    ],
    stopRule:
      "Stop the set when your front knee drifts inside your foot, your torso pitches forward to help, or you are catching your balance on the wall every rep.",
  },
  {
    id: "squat-07-assisted-single-leg",
    name: "Assisted single-leg squat",
    figureId: "squat",
    modifier: { unilateral: true },
    safetyCritical: true,
    cues: [
      "Safety check first: only start this rung if you can stand out of a deep two-legged squat with no help at all. A single-leg squat that fails does it with the knee collapsing inward under your whole weight. Then stand on one leg with one hand flat on a wall at shoulder height, the other leg held straight out in front, low but clear of the floor.",
      "Lower on the standing leg as far as you can control, aiming for that thigh at parallel, then stand back up. Use the hand for as little help as gets you through the rep, and a little less each session.",
      "Steady tempo, one second down, one second up, no bottom hold. Reps count per leg. Leverage, not the clock, is what makes this rung hard.",
    ],
    stopRule:
      "Stop the set when the supporting hand starts pushing you up rather than steadying you, or when the standing heel lifts off the floor.",
  },
  {
    id: "squat-08-pistol-progression",
    name: "Pistol squat progression",
    figureId: "squat",
    safetyCritical: true,
    modifier: { unilateral: true },
    cues: [
      "Safety check first: only start this rung once rung 7 is controlled all the way down, because here there is no hand on the wall to catch you. Then stand on one leg, free leg straight out in front, arms forward, with a firm stack of folded blankets behind you at the lowest height you can still stand up from unaided.",
      "Lower under control until you just touch the stack — touch, do not sit and rest — then stand straight back up on the same leg. Take a blanket off the stack as you get stronger; a full pistol is a touch down beside your own heel.",
      "Steady tempo, one second down, one second up, no hold. Reps count per leg, and the free foot stays off the floor for the whole set.",
    ],
    stopRule:
      "Stop the set when you drop onto the stack instead of touching it, when the free foot touches down to help, or when the standing knee twists inward.",
  },
];

const HINGE_RUNGS: readonly Rung[] = [
  {
    id: "hinge-01-glute-bridge",
    name: "Glute bridge",
    figureId: "hinge",
    cues: [
      "Lie on your back, knees bent, heels about a hand's length from your backside, feet hip-width and flat. Arms by your sides, palms down.",
      "Drive through your heels and lift your hips until you are a straight line from knee to shoulder, then lower until your backside just brushes the floor. Brushing is the bottom of the rep — do not settle and rest there.",
      "Steady tempo, about one second up and one second down, with no hold at the top. This rung has no pause. Squeeze your glutes to finish the lift; do not arch your lower back to gain height.",
    ],
    stopRule:
      "Stop the set when you feel the work in your lower back instead of your glutes and hamstrings, or when your hips stop reaching the straight line.",
  },
  {
    id: "hinge-02-glute-bridge-2s-top-hold",
    name: "Glute bridge, 2-second hold at the top",
    figureId: "hinge",
    modifier: { pauseSeconds: 2, pauseAt: "top" },
    cues: [
      "Same setup as rung 1: on your back, heels a hand's length from your backside, feet hip-width and flat.",
      "Lift your hips to the straight knee-to-shoulder line, then hold still there for two seconds with your glutes squeezed hard and your ribs pulled down so your lower back stays flat. Then lower over about one second until your backside brushes the floor.",
      "The hold is at the top of every rep, not the bottom: rung 1 passes straight through the top, this rung stops there and counts two. Do not trade it for a rest at the bottom — the bottom is still just a brush.",
    ],
    stopRule:
      "Stop the set when the two-second hold makes your lower back arch or your hamstrings cramp, or when your hips sink during the hold.",
  },
  {
    id: "hinge-03-single-leg-bridge",
    name: "Single-leg glute bridge",
    figureId: "hinge",
    modifier: { unilateral: true },
    cues: [
      "On your back with one foot flat, heel a hand's length from your backside; lift the other leg with the knee bent and the shin roughly level, or hold it straight up. Arms by your sides for balance.",
      "Push through the one planted heel and lift until knee, hip and shoulder line up, keeping your hips dead level — no dipping toward the free-leg side. Lower until your backside brushes the floor.",
      "Steady tempo, one second up, one second down, and no hold at the top: rung 2's two-second pause is dropped here because one leg now does all the work. Reps count per side — finish one side, then switch.",
    ],
    stopRule:
      "Stop the set when your hips tilt, when the planted foot slides or your toes claw the floor, or when your hips stop reaching the straight line.",
  },
  {
    id: "hinge-04-single-leg-heel-far",
    name: "Single-leg glute bridge, heel far from your hips",
    figureId: "hinge",
    modifier: { unilateral: true },
    cues: [
      "On your back with one foot flat and that heel pushed out until the knee is only slightly bent — roughly two hand-lengths further from your backside than on rung 3. Lift the other leg, knee bent or straight, arms by your sides.",
      "Push down through the far heel and lift your hips until knee, hip and shoulder line up, hips dead level with no dip toward the free-leg side, then lower until your backside brushes the floor.",
      "Steady tempo, one second up, one second down, still no hold at the top. The only change from rung 3 is how far out the heel sits: the straighter leg moves the work off your glutes and onto your hamstrings. Reps count per side — finish one side, then switch.",
    ],
    stopRule:
      "Stop the set when your hips tilt, when the planted heel slides further away from you, or when your hamstring cramps rather than working hard.",
  },
  {
    id: "hinge-04a-sliding-curl-half-range",
    name: "Sliding leg curl, halfway out",
    figureId: "hinge",
    cues: [
      "Lie on your back on a smooth floor with a folded towel under each heel, knees bent about 90°, feet hip-width. Lift your hips into a bridge, one straight line from knee to shoulder, and keep them up for the whole set.",
      "Slide both heels away only about halfway to straight legs, then pull them back in under your knees. Your hips stay up the whole time. Stopping halfway keeps the lever short while your hamstrings learn the slide.",
      "Steady tempo: about two seconds out and two seconds back, no pause at either end. Rung 4 kept one heel planted far out. Now both heels slide on towels, but only halfway. Rung 5 takes them all the way out.",
    ],
    stopRule:
      "Stop the set when your hips sink while the heels travel, when you cannot pull the heels back in without your hips dropping, or when a hamstring cramps.",
  },
  {
    id: "hinge-05-sliding-leg-curl",
    name: "Bilateral sliding leg curl",
    figureId: "hinge",
    cues: [
      "Lie on your back on a smooth floor with a folded towel under each heel, knees bent about 90°, feet hip-width. Lift your hips into a bridge — one straight line from knee to shoulder — and keep them up for every rep of the set.",
      "Keeping your hips up, slide both heels slowly away until your legs are nearly straight, then pull them back in under your knees. Your hips must not drop while the heels travel; holding that height is the exercise.",
      "Steady tempo: about two seconds sliding out, two seconds pulling back in, with no pause at either end. Both legs work together on this rung. Rung 4a stopped halfway. Now the heels travel all the way out.",
    ],
    stopRule:
      "Stop the set when your hips sink as the heels slide out, when your lower back arches to keep the height, or when your hamstrings cramp. A cramp is a stop, not something to push through.",
  },
  {
    id: "hinge-06-sliding-curl-eccentric",
    name: "Sliding leg curl, 5-second slide out only",
    figureId: "hinge",
    modifier: { eccentricSeconds: 5 },
    cues: [
      "Same setup as rung 5: a folded towel under each heel on a smooth floor, knees bent, hips lifted into the straight knee-to-shoulder line.",
      'Now stretch the slide out to five full seconds — "five, four, three, two, one" as your heels travel away and your legs straighten — resisting slowly and fighting for every inch with your hamstrings.',
      "Then let your hips down to the floor, pull your feet back in with the hips resting down, and lift into the bridge again for the next rep. That is the second difference from rung 5: five seconds out instead of two, and no loaded curl back in.",
    ],
    stopRule:
      "Stop the set the moment the slide collapses into a slither you cannot slow, or at any sharp pull behind your thigh. Soreness two days later is expected; sharp pain during a rep ends the set.",
  },
  {
    id: "hinge-07-single-leg-slide",
    name: "Single-leg sliding leg curl",
    figureId: "hinge",
    modifier: { unilateral: true },
    cues: [
      "Same bridge setup as rung 5 but with only one heel on a folded towel. Hold the other leg clear of the floor with the knee bent, and lift your hips into the straight knee-to-shoulder line.",
      "Slide the working heel slowly away until that leg is nearly straight, then pull it back in under your knee, hips staying up the whole time and level from side to side.",
      "Steady tempo, about two seconds out and two seconds back, no pause at either end — do not carry rung 6's five-second count over. One leg now carries all of it, which is the only change from rung 5. Reps count per side — finish one side, then switch.",
    ],
    stopRule:
      "Stop the set when your hips drop or tilt toward the free leg, when the heel skids out faster than you meant to let it, or when your hamstring cramps.",
  },
];

const CORE_RUNGS: readonly Rung[] = [
  {
    id: "core-01-dead-bug",
    name: "Dead bug",
    figureId: "plank",
    range: SEC_20_45,
    cues: [
      "Lie on your back with both arms pointing straight at the ceiling and both knees bent 90° above your hips. Press your lower back flat into the floor and keep it pressed for the whole hold — that flatness is the exercise.",
      "Slowly reach one arm overhead and the opposite leg out straight and low, just above the floor, then bring both back and swap sides. Keep alternating, slowly, for the whole time on the clock.",
      "Breathe out as you extend. The clock runs continuously — there is no rest between sides.",
    ],
    stopRule:
      "Stop the clock when your lower back lifts away from the floor and you cannot press it back down, even if time remains.",
  },
  {
    id: "core-02-plank",
    name: "Front plank",
    figureId: "plank",
    range: SEC_20_60,
    cues: [
      "Forearms on the floor with your elbows directly under your shoulders, feet hip-width, one straight line from heels to head, hips level with your shoulders.",
      "Squeeze your glutes, tuck your ribs down toward your hips, and push the floor away with your forearms. Hold still and breathe normally for the whole time — this is a hold, not a rest position.",
      "Look at the floor just ahead of your hands so your neck stays in line with your spine.",
    ],
    stopRule:
      "Stop the clock when your hips sag toward the floor or ride up into a pike and you cannot correct it. A sagging plank trains nothing and loads your lower back.",
  },
  {
    id: "core-03-side-plank",
    name: "Side plank",
    figureId: "plank",
    modifier: { unilateral: true },
    range: SEC_30_90,
    cues: [
      "Lie on one side with your forearm on the floor, elbow directly under your shoulder, feet stacked — or the lower knee down if stacking is too much. Lift your hips into one straight line from ankle to head.",
      "Push your bottom shoulder away from the floor and hold still with your hips stacked: the top hip must not drift backward or sink. Breathe normally.",
      "The number on the clock is the total across both sides, not each side. Split it evenly — half the seconds on one side, half on the other, and switch at the halfway point.",
    ],
    stopRule: "Stop the clock when the bottom hip sinks or you have to roll your chest toward the floor to stay up.",
  },
  {
    id: "core-04-hollow-hold",
    name: "Hollow hold",
    figureId: "plank",
    range: SEC_15_45,
    safetyCritical: true,
    cues: [
      "Safety check first: lie on your back, press your lower back flat into the floor, then lift your shoulder blades and legs a few inches clear with your arms reaching back past your ears. If your lower back peels away from the floor, bend your knees or bring your arms down by your sides until it presses flat again. Only start the clock once it does.",
      "Hold that shallow banana shape absolutely still and take short, controlled breaths. An arched lower back under a long lever is how this rung hurts people, so shorten the lever rather than holding on.",
      "Nothing moves during this hold. It is the same shape as rung 5 but with no rocking at all.",
    ],
    stopRule:
      "Stop the clock when your lower back lifts off the floor and you cannot get it back down even after shortening your arms and legs.",
  },
  {
    id: "core-05-hollow-rock",
    name: "Hollow rock",
    figureId: "plank",
    range: SEC_15_45,
    safetyCritical: true,
    cues: [
      "Safety check first: set up in exactly the hollow position of rung 4 — lower back pressed flat, shoulder blades and heels off the floor, arms overhead — and do not start rocking until you can hold that shape still. A rock driven by an arching back loads your lumbar spine instead of your abs.",
      "Now rock the whole rigid shape back and forth between your upper back and your hips, like a rocking horse. The rock comes from staying stiff and shifting as one piece — your hips and shoulders must not open and close.",
      "Keep rocking continuously for the whole time on the clock. Rung 4 is dead still; this rung never stops moving.",
    ],
    stopRule:
      "Stop the clock when your body starts folding and unfolding to make the rock happen, or when your heels or shoulders drop to the floor.",
  },
  {
    id: "core-06-tuck-l-sit",
    name: "Tuck L-sit progression",
    figureId: "plank",
    range: SEC_10_30,
    safetyCritical: true,
    cues: [
      "Safety check first: sit on the floor with your hands flat beside your hips, or on two low books for extra clearance, shoulders pressed down away from your ears and elbows locked straight. If your wrists already sting in that position, do not start the clock — this rung fails through the wrists, not the abs.",
      "Push into the floor, lift your backside clear, and hold both knees tucked toward your chest with your feet off the floor. Only your hands touch the ground.",
      "Hold still for the time on the clock. As it gets easier, extend your feet toward straight legs — but keep the tuck if straightening rounds your back.",
    ],
    stopRule:
      "Stop the clock the moment your feet touch down or your elbows bend. Stop the set entirely if your wrists sting rather than your abs and shoulders working.",
  },
];

const PULL_RUNGS: readonly Rung[] = [
  {
    id: "pull-01-prone-y",
    name: "Prone Y raise",
    figureId: "prone",
    range: SEC_10_30,
    cues: [
      "Lie face down with your forehead on a folded towel, arms straight overhead and angled out about 45° each side so they form a Y. Thumbs pointing up.",
      "Pull your shoulder blades down and together first, then lift both arms a few inches off the floor and hold. The lift is small — the work is the squeeze between your shoulder blades, not the height of your hands.",
      "Hold for the time on the clock, breathing normally, forehead staying on the towel and legs relaxed. Do not lift your chest or arch your lower back to gain height.",
    ],
    stopRule:
      "Stop the clock when your shoulders creep toward your ears, when your neck starts doing the work, or when your arms drift back down to the floor.",
  },
  {
    id: "pull-02-prone-t",
    name: "Prone T raise",
    figureId: "prone",
    range: SEC_10_30,
    cues: [
      "Same face-down setup, forehead on the towel — but your arms now go straight out to the sides at shoulder height, making a T. Thumbs up.",
      "Squeeze your shoulder blades together and lift both arms a few inches, then hold still. The T angle puts the work lower between your shoulder blades than rung 1's Y did.",
      "Hold for the whole time on the clock, chest and forehead staying down and your lower back quiet.",
    ],
    stopRule:
      "Stop the clock when your shoulders shrug toward your ears, when your chest lifts off the floor to help, or when your arms sink.",
  },
  {
    id: "pull-03-ytw-combo",
    name: "Prone Y-T-W combo",
    figureId: "prone",
    range: SEC_20_45,
    cues: [
      "Face down, forehead on the towel, arms overhead in the Y position from rung 1.",
      "Hold the Y for a slow count of three, sweep your arms out to the T for three, then bend your elbows and pull them down to your ribs with palms facing forward for a W — three again. Then start over at the Y.",
      "Your hands stay off the floor for the entire time on the clock: the positions change, the hold never breaks. That unbroken flow is what makes this harder than holding one shape.",
    ],
    stopRule:
      "Stop the clock when your hands have to touch down between positions, or when your shoulders shrug up and the squeeze moves into your neck.",
  },
  {
    id: "pull-04-reverse-snow-angel",
    name: "Reverse snow angel",
    figureId: "prone",
    range: SEC_20_45,
    cues: [
      "Face down, forehead on the towel, arms straight overhead with the backs of your hands held off the floor, thumbs up.",
      "Keeping your arms straight and clear of the floor the whole time, sweep them slowly out and all the way down to your hips, then slowly back overhead. One sweep out and back takes about four seconds.",
      "Keep sweeping continuously for the time on the clock. If your hands touch down at either end it does not count — go slower and use a slightly smaller range instead.",
    ],
    stopRule:
      "Stop the clock when your hands drag on the floor, when your lower back starts arching, or when the sweep turns into a jerky swing.",
  },
  {
    id: "pull-05-prone-lat-slide",
    name: "Prone lat slide",
    figureId: "prone",
    range: SEC_20_45,
    modifier: { pauseSeconds: 2, pauseAt: "bottom" },
    cues: [
      "Face down, forehead on the towel, arms overhead and off the floor with elbows slightly bent, palms facing each other.",
      "Pull your elbows down toward your back pockets, driving them as far past your ribs as you can while squeezing your shoulder blades down and together. Hold that end position — the bottom of the pull — completely still for two seconds, then reach slowly back overhead.",
      "Repeat that pull-and-two-second-hold continuously for the time on the clock. Unlike rung 4's constant sweep, this rung stops and squeezes at the bottom of every repetition.",
    ],
    stopRule:
      "Stop the clock when your shoulders shrug up, when your elbows stop clearing your ribs, or when your hands rest on the floor between pulls.",
  },
  {
    id: "pull-06-end-range-isometric",
    name: "End-range isometric hold",
    figureId: "prone",
    range: SEC_20_45,
    cues: [
      "Face down, forehead on the towel. Move into the hardest end position you have earned on rung 5: elbows pulled down past your ribs, shoulder blades pinned down and together, hands off the floor.",
      "Now simply stay there. No movement at all for the whole time on the clock — maximum squeeze held at the very end of the range, breathing shallow and steady.",
      "Drive your shoulder blades down toward your back pockets rather than up toward your ears. The harder the squeeze, the more this rung gives you.",
    ],
    stopRule:
      "Stop the clock when the squeeze fades and your arms start drifting, when your neck takes over, or when you have to shrug to hold the position.",
  },
];

const START_RUNGS: Readonly<Record<Pattern, number>> = {
  push: 2,
  squat: 1,
  hinge: 1,
  core: 1,
  pull: 1,
};

export const LADDERS: Readonly<Record<Pattern, Ladder>> = {
  push: {
    pattern: "push",
    unit: "reps",
    kind: "strength",
    startRungIndex: START_RUNGS.push,
    range: REPS_5_12,
    sessionsPerRung: SESSIONS_PER_RUNG_ROTATING,
    rungs: PUSH_RUNGS,
  },
  squat: {
    pattern: "squat",
    unit: "reps",
    kind: "strength",
    startRungIndex: START_RUNGS.squat,
    range: REPS_5_12,
    sessionsPerRung: SESSIONS_PER_RUNG_ROTATING,
    rungs: SQUAT_RUNGS,
  },
  hinge: {
    pattern: "hinge",
    unit: "reps",
    kind: "strength",
    startRungIndex: START_RUNGS.hinge,
    range: REPS_5_12,
    sessionsPerRung: SESSIONS_PER_RUNG_ROTATING,
    rungs: HINGE_RUNGS,
  },
  core: {
    pattern: "core",
    unit: "seconds",
    kind: "strength",
    startRungIndex: START_RUNGS.core,
    range: SEC_20_45,
    sessionsPerRung: SESSIONS_PER_RUNG_DAILY,
    rungs: CORE_RUNGS,
  },
  pull: {
    pattern: "pull",
    unit: "seconds",
    kind: "postural",
    startRungIndex: START_RUNGS.pull,
    range: SEC_20_45,
    sessionsPerRung: SESSIONS_PER_RUNG_DAILY,
    rungs: PULL_RUNGS,
  },
};

export const NEVER_A_STARTING_RUNG: readonly string[] = [
  "push-09-archer",
  "squat-07-assisted-single-leg",
  "squat-08-pistol-progression",
  "core-04-hollow-hold",
  "core-05-hollow-rock",
  "core-06-tuck-l-sit",
];

export const CARDIO: CardioProtocol = {
  label: "Cardio",
  rounds: 5,
  hardSeconds: 60,
  movements: ["High knees, running in place", "Fast bodyweight squats"],
  prescribedBy: "breathlessness",
  cues: [
    "Five rounds. Tap start, then go as hard as you can for the full sixty seconds — high knees or fast bodyweight squats, whichever you can drive hardest today.",
    "Judge every round by your breathing, not by a count. By the end of the minute you should be breathing far too hard to hold a conversation. There is no number to hit here and there never will be, because a number is something you can quietly pace yourself down to.",
    "Rest as long as you like between rounds — the easy interval is simply the time before you tap Next. A round is only worth anything if you can go genuinely hard in the one after it.",
    "Stop a round early if you feel chest pain, dizziness, or pain in a joint rather than hard work in your legs. Cut the round rather than easing off the intensity of the ones you do.",
  ],
  notice:
    "Five hard minutes twice a week reaches roughly 20–45% of the guideline weekly " +
    "aerobic minimum. The fitness gains are largely achievable at this dose; the " +
    "volume-dependent benefits — blood pressure, blood lipids, the dose-response " +
    "mortality curve — are not. This app would rather say so than imply otherwise.",
};

export function getRung(pattern: Pattern, index: number): Rung {
  const ladder = LADDERS[pattern];
  const rung = ladder.rungs[index];
  if (!rung) {
    throw new Error(
      `getRung: ${pattern} has no rung at index ${index} ` +
        `(valid range 0..${ladder.rungs.length - 1}). ` +
        "Check sessionsDone in the state document.",
    );
  }
  return rung;
}

export function topRungIndex(pattern: Pattern): number {
  return LADDERS[pattern].rungs.length - 1;
}

export function findRungById(rungId: string): Rung | undefined {
  for (const ladder of Object.values(LADDERS)) {
    const match = ladder.rungs.find((rung) => rung.id === rungId);
    if (match) return match;
  }
  return undefined;
}
