import type {
  DayOfWeek,
  DayPlan,
  DifficultyTier,
  Exercise,
  WorkoutStep,
} from "../core/types";
import type { AppLanguage } from "./types";

interface LocalizedExerciseText {
  name: string;
  bodyPart: string;
  equipment: string;
  benefit: string;
  instructions: string;
  breathing: string;
  safety: string;
}

interface LocalizedRoutineText {
  title: string;
  desc: string;
  breathing: string;
  equipment: string;
}

export interface LibraryRoutineItem {
  id: string;
  order_no: number;
  phase: "warmup" | "cooldown";
  title: string;
  description: string;
  breathing_cue: string;
  equipment: string;
  duration_sec: number;
  safety_tip: string;
  image_path: string;
}

const EXERCISE_TRANSLATIONS: Record<
  "en" | "ja" | "zh-CN",
  Record<string, LocalizedExerciseText>
> = {
  en: {
    basic_01: {
      name: "Chair Squat",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Builds leg & glute strength for walking, stairs, and preventing falls.",
      instructions: "Sit on the front edge of a sturdy chair, feet shoulder-width apart. Lean slightly forward, stand up with legs and glutes, then lower slowly until lightly touching the seat.",
      breathing: "Exhale as you stand up, inhale as you sit down",
      safety: "Keep the chair stable against a wall; align knees with toes and never hold your breath.",
    },
    basic_02: {
      name: "Calf Raise",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair or wall",
      benefit: "Strengthens calves, improves circulation, and stabilizes ankles.",
      instructions: "Hold the chair back lightly, rise onto the balls of your feet, pause 1 second at the top, and lower slowly.",
      breathing: "Exhale as you lift heels, inhale as you lower",
      safety: "Use light hand support for balance only; do not lean your weight onto the chair.",
    },
    basic_03: {
      name: "Side Leg Raise",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Strengthens hip abductors and lateral pelvic stability for steadier walking.",
      instructions: "Stand upright holding the chair back. Slowly lift one leg out to the side without tilting your torso, then lower. Finish both sides for 1 set.",
      breathing: "Exhale as you lift sideways, inhale as you return",
      safety: "Keep your upper body upright; raise only as high as your hips stay level.",
    },
    basic_04: {
      name: "Hip Extension",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Strengthens glutes and walking push-off while supporting the lower back.",
      instructions: "Stand upright holding the chair back. Keep one knee straight and lift that leg slowly behind you without arching your lower back. Finish both sides for 1 set.",
      breathing: "Exhale as you lift back, inhale as you lower",
      safety: "Do not lift too high or arch your lower back.",
    },
    basic_05: {
      name: "Wall Sit Hold",
      bodyPart: "Lower Body",
      equipment: "Flat wall",
      benefit: "Safely builds thigh endurance and knee joint support.",
      instructions: "Lean your back against a wall, step half a foot forward, slide down until knees bend comfortably without pain, and hold 15–30 seconds.",
      breathing: "Breathe steadily throughout; never hold your breath",
      safety: "Slide higher for a shallower bend if your knees feel pressure.",
    },
    basic_06: {
      name: "Wall Push-up",
      bodyPart: "Upper & Back",
      equipment: "Flat wall",
      benefit: "Safely trains chest, shoulders, and arm pushing strength.",
      instructions: "Face a wall with hands shoulder-width apart. Keep your body straight, bend elbows toward the wall, then push back strongly.",
      breathing: "Inhale as you lean in, exhale as you push away",
      safety: "Keep elbows at about 45 degrees and avoid shrugging or sagging hips.",
    },
    basic_07: {
      name: "W-Squeeze / Wall Angels",
      bodyPart: "Upper & Back",
      equipment: "Bodyweight (or wall)",
      benefit: "Improves rounded posture and strengthens upper back muscles.",
      instructions: "Stand straight or against a wall, raise arms into a 'W' shape, squeeze shoulder blades together and down, hold 2 seconds, and relax.",
      breathing: "Exhale while squeezing blades, inhale as you relax",
      safety: "Keep neck relaxed and chin tucked; avoid shrugging shoulders.",
    },
    basic_08: {
      name: "Overhead Arm Press",
      bodyPart: "Upper & Back",
      equipment: "Bodyweight (standing/seated)",
      benefit: "Maintains shoulder mobility and strength for reaching overhead.",
      instructions: "Sit or stand tall with fists beside your shoulders. Press both arms slowly overhead without shrugging, then lower with control.",
      breathing: "Exhale as you press up, inhale as you lower",
      safety: "Limit height to a comfortable pain-free range if shoulders feel tight.",
    },
    basic_09: {
      name: "Bird-Dog (Chair)",
      bodyPart: "Core & Balance",
      equipment: "Sturdy chair or bed edge",
      benefit: "Trains deep core and balance safely without kneeling on the floor.",
      instructions: "Place hands on a sturdy chair seat, brace your core, and alternate extending opposite arm and leg straight out. Hold 2 seconds and switch.",
      breathing: "Exhale as you extend, inhale as you return",
      safety: "Place the chair against a wall so it cannot slide; keep hips level.",
    },
    basic_10: {
      name: "Dead Bug",
      bodyPart: "Core & Balance",
      equipment: "Yoga mat or firm bed",
      benefit: "Wakes up deep core muscles safely with zero neck or back strain.",
      instructions: "Lie on your back with knees bent and lower back pressed flat. Raise arms up, then alternate lowering one foot toward the floor while reaching the opposite arm overhead.",
      breathing: "Exhale as arm and leg extend, inhale as they return",
      safety: "Keep your lower back pressed gently against the mat; shorten leg reach if your back arches.",
    },
    adv_01: {
      name: "Air Squat",
      bodyPart: "Lower Body",
      equipment: "Bodyweight",
      benefit: "Builds full lower-body strength and daily sit-to-stand power.",
      instructions: "Stand with feet shoulder-width apart, toes slightly out. Push hips back and squat down until thighs are near parallel, arms forward for balance, then drive up.",
      breathing: "Inhale as you squat down, exhale as you stand up",
      safety: "Keep knees aligned with toes; keep a chair behind you if needed for confidence.",
    },
    adv_02: {
      name: "Single-Leg Calf Raise",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Doubles single-leg calf load and boosts ankle stability.",
      instructions: "Lightly hold the chair back on one foot with the other foot lifted slightly. Raise heel high, pause 1 second, and lower slowly. Finish both sides for 1 set.",
      breathing: "Exhale as you lift, inhale as you lower",
      safety: "Touch heel gently at the bottom before the next rep; keep torso steady.",
    },
    adv_03: {
      name: "Reverse Lunge",
      bodyPart: "Lower Body",
      equipment: "Bodyweight (chair optional)",
      benefit: "Trains thighs, glutes, and balance while being kinder to knees than forward lunges.",
      instructions: "Hands on hips, step one foot far back and lower until both knees bend about 90 degrees, then push through the front foot to return and alternate sides.",
      breathing: "Inhale as you step back and lower, exhale as you push up",
      safety: "Keep torso upright; place a chair beside you for light balance if needed.",
    },
    adv_04: {
      name: "Side Lunge",
      bodyPart: "Lower Body",
      equipment: "Bodyweight",
      benefit: "Strengthens lateral movement and hip stabilizers to prevent sideways slips.",
      instructions: "Take a wide step sideways, bend that knee and sit hips back while keeping the other leg straight, then push back to center and alternate.",
      breathing: "Inhale as you sit into the lunge, exhale as you push back",
      safety: "Point toes forward and push hips back so knees do not jut forward.",
    },
    adv_05: {
      name: "Single-Leg Glute Bridge",
      bodyPart: "Lower Body",
      equipment: "Yoga mat",
      benefit: "Targets glutes and hamstrings on each side to stabilize hips and back.",
      instructions: "Lie on your back with knees bent, extend one leg straight up, press through the planted heel to lift hips into a straight line, pause 1 second, and lower.",
      breathing: "Exhale as you lift hips, inhale as you lower",
      safety: "Avoid overarching your lower back; squeeze the glute of the planted leg.",
    },
    adv_06: {
      name: "Knee Push-up",
      bodyPart: "Upper & Back",
      equipment: "Yoga mat",
      benefit: "Increases upper-body load to tone chest, arms, and core stability.",
      instructions: "Kneel on a mat with hands slightly wider than shoulders. Keep head, back, hips, and knees in a straight line, lower chest toward floor, and push up.",
      breathing: "Inhale as you lower, exhale as you push up",
      safety: "Keep elbows at 45 degrees; place a folded towel under knees if needed.",
    },
    adv_07: {
      name: "Superman / Prone W-Lift",
      bodyPart: "Upper & Back",
      equipment: "Yoga mat",
      benefit: "Strengthens spinal erectors and upper back against gravity for better posture.",
      instructions: "Lie face down with arms bent in a 'W'. Exhale to lift chest, arms, and legs slightly off the mat, squeeze shoulder blades for 2 seconds, and lower.",
      breathing: "Exhale as you lift and squeeze, inhale as you lower",
      safety: "Look slightly down toward the floor; do not crank your neck upward.",
    },
    adv_08: {
      name: "Chair Tricep Dips",
      bodyPart: "Upper & Back",
      equipment: "Sturdy chair against wall",
      benefit: "Firms the back of your arms and builds upper-body support strength.",
      instructions: "Sit on the front edge of a wall-braced chair with hands gripping the edge. Slide hips forward, bend elbows to lower vertically, and press back up.",
      breathing: "Inhale as you lower, exhale as you press up",
      safety: "Chair must be against a wall; keep shoulders pressed down away from ears.",
    },
    adv_09: {
      name: "Forearm Plank",
      bodyPart: "Core & Balance",
      equipment: "Yoga mat",
      benefit: "Strengthens deep core stabilizers and spine protection.",
      instructions: "Rest on forearms with elbows under shoulders and toes on the mat. Brace abs and glutes into a straight line for 30–45 seconds.",
      breathing: "Breathe calmly and evenly; never hold your breath",
      safety: "Do not let hips sag or pike high; stop or drop knees if your lower back aches.",
    },
    adv_10: {
      name: "Slow Mountain Climber",
      bodyPart: "Core & Balance",
      equipment: "Yoga mat",
      benefit: "Combines controlled deep core work with gentle cardio conditioning.",
      instructions: "Hold a high plank on straight arms, brace your core, and slowly alternate drawing each knee smoothly toward your chest.",
      breathing: "Exhale as knee drives forward, inhale as foot returns",
      safety: "Keep hips steady without bouncing; pad wrists or drop back to Dead Bug if sore.",
    },
    expert_01: {
      name: "Bulgarian Split Squat",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Deeply strengthens single-leg quads, glutes, and balance control.",
      instructions: "Stand facing away from a chair, rest the top of one foot on the seat, lower your hips until the front thigh is near parallel, and drive back up. Finish both sides for 1 set.",
      breathing: "Inhale as you lower, exhale as you stand up",
      safety: "Brace the chair against a wall; align front knee with toes.",
    },
    expert_02: {
      name: "Eccentric Single-Leg Calf Raise",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair",
      benefit: "Builds tendon resilience, slow lowering control, and ankle power.",
      instructions: "Lightly hold the chair back on one foot, lift high and hold 2 seconds, then lower your heel over a slow 3-second count. Finish both sides for 1 set.",
      breathing: "Exhale at the top, inhale slowly during the 3s descent",
      safety: "Keep posture tall without rounding shoulders.",
    },
    expert_03: {
      name: "Reverse Lunge to Knee Drive",
      bodyPart: "Lower Body",
      equipment: "Bodyweight",
      benefit: "Combines leg power with dynamic single-leg balance for fall-prevention reflexes.",
      instructions: "Step one leg back into a 90-degree lunge, then drive powerfully off the front foot while lifting the back knee up to waist height for 1 second. Finish both sides for 1 set.",
      breathing: "Inhale on the lunge, exhale powerfully as knee drives up",
      safety: "Engage your core; keep a chair nearby if you need light touch balance.",
    },
    expert_04: {
      name: "Alternating Deep Side Lunge",
      bodyPart: "Lower Body",
      equipment: "Bodyweight",
      benefit: "Improves inner-thigh flexibility, hip mobility, and lateral agility.",
      instructions: "Stand wide, sit deeply into a left side lunge with right leg straight, then smoothly glide low across to the right side lunge, alternating with control.",
      breathing: "Inhale as you sit into each side, exhale as you shift",
      safety: "Keep feet flat and knees tracking over toes; stay within pain-free depth.",
    },
    expert_05: {
      name: "Elevated Single-Leg Glute Bridge",
      bodyPart: "Lower Body",
      equipment: "Sturdy chair & mat",
      benefit: "Increases hip extension range and hamstring recruitment.",
      instructions: "Lie on a mat with one heel resting on a wall-braced chair and the other leg raised straight. Press hips up into a straight line, hold 1s, and lower. Finish both sides for 1 set.",
      breathing: "Exhale as you drive hips up, inhale as you lower",
      safety: "Ensure the chair cannot slide; drive from glutes rather than arching the lower back.",
    },
    expert_06: {
      name: "Standard Push-up",
      bodyPart: "Upper & Back",
      equipment: "Yoga mat",
      benefit: "Challenges full bodyweight strength across chest, shoulders, arms, and core.",
      instructions: "Hands slightly wider than shoulders, toes on mat, body straight from head to heels. Lower chest near the mat and push back up smoothly.",
      breathing: "Inhale as you lower, exhale as you push up",
      safety: "Keep elbows at 45 degrees and hips level; drop to knees if wrists or back strain.",
    },
    expert_07: {
      name: "Prone Y-T-W Back Raise",
      bodyPart: "Upper & Back",
      equipment: "Yoga mat",
      benefit: "Activates upper back, mid/lower traps, and rotator cuffs at multiple angles.",
      instructions: "Lie face down with chest lifted slightly. Sweep arms smoothly from Y to T to W, squeezing shoulder blades together for 2 seconds before lowering.",
      breathing: "Exhale as arms sweep and squeeze, inhale as you relax",
      safety: "Keep gaze down toward the mat to avoid straining your neck.",
    },
    expert_08: {
      name: "Straight-Leg Chair Dips",
      bodyPart: "Upper & Back",
      equipment: "Sturdy chair against wall",
      benefit: "Maximizes tricep and anterior shoulder strength with legs extended.",
      instructions: "Grip the front edge of a wall-braced chair with legs extended straight ahead on heels. Lower vertically until upper arms approach parallel, then press up.",
      breathing: "Inhale as you lower, exhale as you press up",
      safety: "Keep shoulders depressed away from ears; bend knees slightly if shoulders feel tight.",
    },
    expert_09: {
      name: "Plank Leg Lifts",
      bodyPart: "Core & Balance",
      equipment: "Yoga mat",
      benefit: "Adds anti-rotation glute & core stability challenge to the forearm plank.",
      instructions: "Hold a steady forearm plank without twisting your hips. Slowly alternate lifting each straight leg about 15 cm off the mat, pausing 1 second.",
      breathing: "Exhale as you lift a foot, inhale as you place it down",
      safety: "Keep lifts small and controlled so your lower back never sags.",
    },
    expert_10: {
      name: "Cross-Body Mountain Climber",
      bodyPart: "Core & Balance",
      equipment: "Yoga mat",
      benefit: "Engages obliques, rotational core control, and cardio endurance.",
      instructions: "From a high plank, slowly draw your left knee diagonally toward your right elbow, return, and alternate right knee toward left elbow.",
      breathing: "Exhale on the cross knee drive, inhale on return",
      safety: "Keep shoulders stacked over wrists; switch to standard climber or Dead Bug if wrists ache.",
    },
  },
  ja: {
    basic_01: {
      name: "椅子スクワット",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "歩行・階段の上り下り・転倒予防に必要な脚とお尻の筋力を鍛えます。",
      instructions: "安定した椅子の前端に座り、足を肩幅に開きます。少し前傾して太ももと臀部の力で立ち上がり、お尻が座面に軽く触れる位置までゆっくり戻します。",
      breathing: "立ち上がるときに息を吐き、座るときに吸います",
      safety: "椅子が滑らないよう固定し、ひざはつま先と同じ向きで息を止めないこと。",
    },
    basic_02: {
      name: "椅子つかまりカーフレイズ",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子または壁",
      benefit: "ふくらはぎの筋力、下半身の血流、足首の安定性を高めます。",
      instructions: "背もたれに軽く手を添え、かかとをゆっくり高く上げて1秒キープし、ゆっくり下ろします。",
      breathing: "かかとを上げるときに吐き、下ろすときに吸います",
      safety: "手はバランス補助に軽く添えるだけにし、体重を預けすぎないように。",
    },
    basic_03: {
      name: "椅子つかまりサイドレッグレイズ",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "中臀筋と骨盤の左右安定性を鍛え、歩行を安定させます。",
      instructions: "背もたれを持ってまっすぐ立ち、上体を傾けずに片足をゆっくり横へ上げて下ろします。左右両方行って1セットです。",
      breathing: "横へ上げるときに吐き、戻すときに吸います",
      safety: "上体が反対側へ傾かない範囲の高さで行いましょう。",
    },
    basic_04: {
      name: "椅子つかまりヒップエクステンション",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "大臀筋と歩く推進力を高め、腰椎を支えます。",
      instructions: "背もたれを持って立ち、ひざを伸ばしたまま片足をゆっくり後ろへ引き上げてお尻を締め、ゆっくり戻します。左右で1セット。",
      breathing: "後ろへ上げるときに吐き、下ろすときに吸います",
      safety: "腰を反らせすぎないように、お尻の収縮を意識してください。",
    },
    basic_05: {
      name: "壁もたれハーフスクワットキープ",
      bodyPart: "下半身・お尻",
      equipment: "平らな壁",
      benefit: "ひざを守りながら太もも前面の持久力を安全に高めます。",
      instructions: "壁に背中をつけて半歩前に立ち、ひざが痛まない角度までゆっくり腰を落として15〜30秒キープします。",
      breathing: "終始自然な呼吸を続け、絶対に息を止めないでください",
      safety: "ひざに負担を感じる場合は腰の位置を少し高くして浅めに保ちましょう。",
    },
    basic_06: {
      name: "壁プッシュアップ",
      bodyPart: "上半身・背中",
      equipment: "平らな壁",
      benefit: "胸・肩・腕の押す力を安全に鍛え、日常の押し動作を楽にします。",
      instructions: "壁に向かい肩幅で手をつき、体を一直線に保ったままひじを曲げて壁に近づき、力強く押し戻します。",
      breathing: "壁に近づくときに吸い、押し戻すときに吐きます",
      safety: "ひじは斜め下45度程度にし、肩をすくめたり腰を反らせたりしないこと。",
    },
    basic_07: {
      name: "W字背中引き締め",
      bodyPart: "上半身・背中",
      equipment: "自重（壁も可）",
      benefit: "猫背・巻き肩を改善し、美しい背中の姿勢を保ちます。",
      instructions: "まっすぐ立つか壁に背をつけ、両腕を「W」の字に構えて肩甲骨を中央へ引き下げ2秒キープして緩めます。",
      breathing: "肩甲骨を寄せてキープするときに吐き、戻すときに吸います",
      safety: "首に力を入れず、肩が上がらないよう意識しましょう。",
    },
    basic_08: {
      name: "自重ショルダープレス",
      bodyPart: "上半身・背中",
      equipment: "自重（立位・座位）",
      benefit: "肩の可動域と高い所へ手を伸ばす筋力を維持します。",
      instructions: "立位または座位で胸を張り、肩の横に握り拳を構えてから、肩をすくめずにゆっくり真上へ押し上げ戻します。",
      breathing: "上へ押し上げるときに吐き、下ろすときに吸います",
      safety: "肩に引っかかり感がある場合は無理のない高さまでにとどめてください。",
    },
    basic_09: {
      name: "バードドッグ（椅子サポート版）",
      bodyPart: "体幹・バランス",
      equipment: "安定した椅子・ベッド縁",
      benefit: "ひざを床につけずに体幹深部と協調性を安全に鍛えます。",
      instructions: "安定した椅子の座面に両手をつき、お腹を軽く締めて「右手と左足」を前後に伸ばし2秒キープして交互に行います。",
      breathing: "手足を伸ばしてキープするときに吐き、戻すときに吸います",
      safety: "椅子が動かないよう壁につけ、骨盤が傾かないように保ちます。",
    },
    basic_10: {
      name: "デッドバグ（仰向け）",
      bodyPart: "体幹・バランス",
      equipment: "ヨガマットまたは布団",
      benefit: "首や腰に負担をかけず深層腹筋を目覚めさせます。",
      instructions: "仰向けでひざを曲げ腰を床につけ、両腕を天井へ伸ばし、片足と反対側の腕を交互にゆっくり伸ばして戻します。",
      breathing: "手足を伸ばすときに吐き、戻すときに吸います",
      safety: "腰が浮く場合は足を下げる幅を小さく調整してください。",
    },
    adv_01: {
      name: "エアスクワット",
      bodyPart: "下半身・お尻",
      equipment: "自重",
      benefit: "下半身全体の筋力と立ち上がり動作の安定性を高めます。",
      instructions: "足を肩幅に開き、お尻を後ろへ引きながら太ももが床と平行近くまでゆっくり（約2秒）しゃがみ、力強く立ち上がります。",
      breathing: "しゃがむときに吸い、立ち上がるときに吐きます",
      safety: "ひざが内側に入らないようにつま先と向きを揃えましょう。",
    },
    adv_02: {
      name: "片足カーフレイズ",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "片側負荷で強度を倍増し、足首の安定性を飛躍的に高めます。",
      instructions: "背もたれに軽く手を添えて片足で立ち、かかとをできる限り高く上げて1秒止め、ゆっくり下ろします。左右で1セット。",
      breathing: "上げるときに吐き、下ろすときに吸います",
      safety: "かかとが床に軽く触れたら次の回数へ進みましょう。",
    },
    adv_03: {
      name: "リバースランジ",
      bodyPart: "下半身・お尻",
      equipment: "自重（椅子補助可）",
      benefit: "ひざに優しく太もも前後と動的バランスを同時に鍛えます。",
      instructions: "腰に手を当て片足を大きく後ろへ引いて両ひざ約90度まで落とし、前足で押して戻し左右交互に繰り返します。",
      breathing: "後ろへ引いて下げるときに吸い、押し戻すときに吐きます",
      safety: "上体をまっすぐ保ち、不安な場合は横に椅子を置いてください。",
    },
    adv_04: {
      name: "サイドランジ",
      bodyPart: "下半身・お尻",
      equipment: "自重",
      benefit: "横方向の踏ん張りと中臀筋を鍛え、横滑りの転倒を防ぎます。",
      instructions: "横へ大きく一歩踏み出し、踏み出した側のひざを曲げてお尻を後ろへ引き、反対脚は伸ばしたまま押し戻して交互に行います。",
      breathing: "横へ踏み込んで下げるときに吸い、戻すときに吐きます",
      safety: "つま先は正面を向け、ひざがつま先より前に出すぎないように。",
    },
    adv_05: {
      name: "片足ヒップリフト",
      bodyPart: "下半身・お尻",
      equipment: "ヨガマット",
      benefit: "片側の大臀筋とハムストリングを集中強化し骨盤を安定させます。",
      instructions: "仰向けでひざを立て片脚を真っすぐ上げ、軸足のかかとで床を押して肩・骨盤・ひざを一直線にし1秒締めて下ろします。",
      breathing: "お尻を押し上げるときに吐き、下ろすときに吸います",
      safety: "腰を反らせず、支える側のお尻の筋肉で持ち上げましょう。",
    },
    adv_06: {
      name: "ひざつきプッシュアップ",
      bodyPart: "上半身・背中",
      equipment: "ヨガマット",
      benefit: "自重負荷を増やし胸・腕・体幹を引き締めます。",
      instructions: "マットにひざをつき肩幅よりやや広く手をつき、頭からひざまで一直線のまま胸を床へ近づけて押し上げます。",
      breathing: "下げるときに吸い、押し上げるときに吐きます",
      safety: "脇は45度程度に保ち、ひざが痛むときはタオルを敷いてください。",
    },
    adv_07: {
      name: "うつ伏せスーパーマンWリフト",
      bodyPart: "上半身・背中",
      equipment: "ヨガマット",
      benefit: "重力に逆らって背筋全体を引き締め姿勢を改善します。",
      instructions: "うつ伏せで両腕をW字に曲げ、息を吐きながら胸・腕・脚を少し浮かせ、肩甲骨を寄せて2秒キープし下ろします。",
      breathing: "浮かせてキープするときに吐き、戻すときに吸います",
      safety: "目線は斜め前の床を見て、首を後ろへ反らしすぎないこと。",
    },
    adv_08: {
      name: "椅子ディップス",
      bodyPart: "上半身・背中",
      equipment: "壁につけた椅子",
      benefit: "二の腕の引き締めと上半身の支持力を高めます。",
      instructions: "壁につけた椅子を背に座面の縁を持ち、お尻を前に浮かせてひじを曲げ体を垂直に沈め、押し上げます。",
      breathing: "下げるときに吸い、押し上げるときに吐きます",
      safety: "椅子は必ず壁に固定し、肩をすくめず下げた状態を保ちます。",
    },
    adv_09: {
      name: "フォアアームプランク",
      bodyPart: "体幹・バランス",
      equipment: "ヨガマット",
      benefit: "体幹深層筋と背骨の安定性を総合的に鍛えます。",
      instructions: "肩の真下にひじをつきつま先を立て、お腹とお尻を締めて全身一直線を30〜45秒キープします。",
      breathing: "息を止めずに一定のリズムで呼吸を続けましょう",
      safety: "腰が落ちたりお尻が上がりすぎたりしないよう注意してください。",
    },
    adv_10: {
      name: "スローマウンテンクライマー",
      bodyPart: "体幹・バランス",
      equipment: "ヨガマット",
      benefit: "体幹の精密なコントロールと脂肪燃焼を両立します。",
      instructions: "腕立て姿勢で体幹を固め、左右のひざを交互にゆっくり胸へ引き寄せます。",
      breathing: "ひざを引き寄せるときに吐き、戻すときに吸います",
      safety: "お尻が上下に揺れないようにし、手首が痛む場合は休憩してください。",
    },
    expert_01: {
      name: "ブルガリアンスクワット",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "片脚ごとの太ももとお尻、高度なバランス力を徹底強化します。",
      instructions: "椅子を背に立ち、片足の甲を座面に乗せて前脚で深くしゃがみ、力強く立ち上がります。左右行って1セット。",
      breathing: "しゃがむときに吸い、立ち上がるときに吐きます",
      safety: "椅子を壁に固定し、前ひざがつま先と同じ方向を向くようにします。",
    },
    expert_02: {
      name: "スロー片足カーフレイズ",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子",
      benefit: "腱の強靭さとブレーキ力・足首の高度な安定性を養います。",
      instructions: "背もたれに軽く手を添えて片足で高く上げ2秒キープし、約3秒かけてゆっくりかかとを下ろします。左右で1セット。",
      breathing: "上で止めて吐き、3秒かけて下ろしながら吸います",
      safety: "上体をまっすぐ保ち、反動を使わないようにします。",
    },
    expert_03: {
      name: "リバースランジ・ニードライブ",
      bodyPart: "下半身・お尻",
      equipment: "自重",
      benefit: "脚力と片足立ちの動的バランスを鍛え、つまずきに強い体を作ります。",
      instructions: "片足を後ろへ引いて90度ランジし、前足で力強く押し上げながら後ろのひざを腰の高さまで引き上げて1秒止めます。左右で1セット。",
      breathing: "下げるときに吸い、ひざを引き上げながら力強く吐きます",
      safety: "体幹を締め、必要なら近くに椅子を置いて行いましょう。",
    },
    expert_04: {
      name: "スライド交互サイドランジ",
      bodyPart: "下半身・お尻",
      equipment: "自重",
      benefit: "内もも・股関節の柔軟性と左右への素早い重心移動を高めます。",
      instructions: "足を大きく広げて立ち、低い重心のまま左右交互に深くサイドランジへ体重を滑らかに移動します。",
      breathing: "各側へ腰を落とすときに吸い、移動時に吐きます",
      safety: "足裏全体を床につけ、無理のない深さで行ってください。",
    },
    expert_05: {
      name: "台乗せ片足ヒップリフト",
      bodyPart: "下半身・お尻",
      equipment: "安定した椅子とマット",
      benefit: "股関節の伸展域を広げ、お尻と太もも裏を最大限に鍛えます。",
      instructions: "仰向けで片足のかかとを壁固定の椅子に乗せ、反対脚を伸ばしたままお尻を高く押し上げ1秒止めます。左右で1セット。",
      breathing: "押し上げるときに吐き、下ろすときに吸います",
      safety: "椅子がずれないことを確認し、腰ではなくお尻で押し上げます。",
    },
    expert_06: {
      name: "スタンダードプッシュアップ",
      bodyPart: "上半身・背中",
      equipment: "ヨガマット",
      benefit: "全体重を支えて胸・肩・腕・体幹を総合的に強化します。",
      instructions: "肩幅より少し広く手をつきつま先立ちで一直線を作り、胸を床近くまで下げて力強く押し上げます。",
      breathing: "下げるときに吸い、押し上げるときに吐きます",
      safety: "腰を落とさず、手首や肩が苦しい場合はひざつき版へ戻しましょう。",
    },
    expert_07: {
      name: "Y-T-W 複合バックレイズ",
      bodyPart: "上半身・背中",
      equipment: "ヨガマット",
      benefit: "多角度から背筋・僧帽筋・肩甲骨周囲を鍛え美しい姿勢を作ります。",
      instructions: "うつ伏せで胸を軽く浮かせ、両腕をY→T→W字の順に動かして肩甲骨を2秒引き締めてから下ろします。",
      breathing: "腕を開いて引き締めるときに吐き、戻すときに吸います",
      safety: "視線は床斜め前に保ち、首を反らせないようにします。",
    },
    expert_08: {
      name: "ストレートレッグ・ディップス",
      bodyPart: "上半身・背中",
      equipment: "壁につけた椅子",
      benefit: "両脚を伸ばして負荷を最大化し、二の腕と肩前部を鍛えます。",
      instructions: "壁につけた椅子の縁を持ち両脚を前へ伸ばしてかかとをつき、体を垂直に沈めて押し上げます。",
      breathing: "沈むときに吸い、押し上げるときに吐きます",
      safety: "肩をすくめず、違和感のあるときはひざを曲げて負荷を下げましょう。",
    },
    expert_09: {
      name: "プランク交互レッグリフト",
      bodyPart: "体幹・バランス",
      equipment: "ヨガマット",
      benefit: "ひねりに耐える強い体幹と骨盤安定力を養成します。",
      instructions: "プランク姿勢で骨盤を固定したまま、左右の足を交互に約15cm浮かせて1秒キープし下ろします。",
      breathing: "足を上げるときに吐き、下ろすときに吸います",
      safety: "高さは少しで十分です。腰が反らない範囲で行いましょう。",
    },
    expert_10: {
      name: "クロスボディ・クライマー",
      bodyPart: "体幹・バランス",
      equipment: "ヨガマット",
      benefit: "腹斜筋と回旋のコントロール、心肺持久力を同時に鍛えます。",
      instructions: "ハイプランクから左ひざを右ひじへ、右ひざを左ひじへと斜めにゆっくり引き寄せ交互に繰り返します。",
      breathing: "ひざを斜めに引き寄せるときに吐き、戻すときに吸います",
      safety: "手首の真上に肩を保ち、無理せず丁寧な速度で行ってください。",
    },
  },
  "zh-CN": {
    basic_01: {
      name: "椅子坐站",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "强化走路、爬楼梯与日常起身能力，预防跌倒",
      instructions: "坐在稳固椅子前缘、双脚与肩同宽，身体微前倾用大腿与臀部发力站起，再慢慢控制坐下，臀部轻触椅面即起。",
      breathing: "站起用力时呼气，慢慢坐下时吸气",
      safety: "椅子务必稳固不滑动；膝盖朝向脚尖方向，切勿憋气。",
    },
    basic_02: {
      name: "扶椅踮脚尖",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子或墙面",
      benefit: "训练小腿肌力、下肢血液循环与脚踝稳定度",
      instructions: "双手轻扶椅背或墙面，脚跟慢慢垫高至最高点停留 1 秒，再缓慢放下。",
      breathing: "垫高脚跟时呼气，缓慢放下时吸气",
      safety: "双手轻扶保持平衡即可，不要把全身重量压在椅背上。",
    },
    basic_03: {
      name: "扶椅侧抬腿",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "强化臀中肌与骨盆左右稳定，行走更平稳",
      instructions: "手扶椅背站直，单脚向侧面缓慢抬起，身体保持正直不歪斜，再慢慢放下。左右脚各做完算 1 组。",
      breathing: "侧抬时呼气，慢慢收回时吸气",
      safety: "上半身不要向对侧歪斜借力，幅度以骨盆稳定为准。",
    },
    basic_04: {
      name: "扶椅后抬腿",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "强化臀大肌与站姿推进力，支撑腰椎稳定",
      instructions: "手扶椅背站直，膝盖伸直将单脚向后方缓慢抬起，感受臀部收紧后再放下，注意不要塌腰。左右脚各做完算 1 组。",
      breathing: "向后抬起时呼气，慢慢放下时吸气",
      safety: "抬腿高度不用太高，避免下背过度反弓造成腰部压力。",
    },
    basic_05: {
      name: "微蹲静止",
      bodyPart: "下肢与臀部",
      equipment: "平整墙面",
      benefit: "安全提升大腿前侧股四头肌耐力与膝关节保护力",
      instructions: "背靠墙壁双脚向前踩半步，慢慢往下滑至膝盖微弯（不超过脚尖、膝盖不痛的角度），维持 15～30 秒。",
      breathing: "全程保持自然规律深呼吸，切勿憋气",
      safety: "若膝盖感到压力，把臀部抬高一点、减少弯曲角度即可。",
    },
    basic_06: {
      name: "靠墙俯卧撑",
      bodyPart: "上肢与背部",
      equipment: "平整墙面",
      benefit: "安全训练胸肌、肩膀与手臂推力，方便日常推门与提物",
      instructions: "面对墙壁站立、双手与肩同宽扶墙，身体呈一直线慢慢弯曲手肘靠近墙面，再用力推回起始位置。",
      breathing: "弯肘靠近墙面时吸气，用力推回时呼气",
      safety: "手肘微朝斜下方约 45 度，不耸肩、腰部不塌陷。",
    },
    basic_07: {
      name: "W 字背肌收缩",
      bodyPart: "上肢与背部",
      equipment: "徒手（可背靠墙）",
      benefit: "改善圆肩驼背，强化上背挺拔肌群与肩颈放松",
      instructions: "站直或背靠墙，双手举起呈「W」字型，将肩胛骨向中间夹紧、往下沉，停留 2 秒后放松还原。",
      breathing: "肩胛夹紧停留时呼气，放松还原时吸气",
      safety: "保持脖子放松、下巴微收，不要刻意耸起肩膀。",
    },
    basic_08: {
      name: "徒手肩推",
      bodyPart: "上肢与背部",
      equipment: "徒手（站姿或坐姿）",
      benefit: "维持肩膀关节活动度与高处取物肌力",
      instructions: "站姿或坐姿挺胸，双手握拳放在肩膀两侧，慢慢向上推举伸直（不耸肩），再缓慢收回。",
      breathing: "向上推举时呼气，缓慢收回时吸气",
      safety: "若肩膀抬高会夹痛，可缩小推举高度至舒适范围即可。",
    },
    basic_09: {
      name: "鸟狗式（扶椅版）",
      bodyPart: "核心与平衡",
      equipment: "稳固椅子或床缘",
      benefit: "不需跪地即可安全训练深层核心、保护腰椎并提升身体协调",
      instructions: "双手撑在稳固的椅子座面或床缘，核心微收不塌腰，轮流将「右手与左脚」向前后延伸打直，停留 2 秒后换边。",
      breathing: "手脚延伸停留时呼气，收回还原时吸气",
      safety: "膝盖不适者免跪地，椅子务必靠墙防滑；保持骨盆稳定不歪斜。",
    },
    basic_10: {
      name: "死虫式（仰躺版）",
      bodyPart: "核心与平衡",
      equipment: "瑜伽垫或平坦床面",
      benefit: "安全唤醒深层腹横肌，完全不压迫颈椎与下背",
      instructions: "仰躺屈膝、下背贴平床面或瑜伽垫，双手举向天花板，轮流将单脚慢慢往下点地（或伸直）同时对侧手往头顶延伸。",
      breathing: "手脚往外延伸时呼气，收回起始位置时吸气",
      safety: "全程确保下背轻贴垫面，若感觉腰部浮起就缩小腿部下放幅度。",
    },
    adv_01: {
      name: "徒手深蹲",
      bodyPart: "下肢与臀部",
      equipment: "徒手",
      benefit: "全面提升臀腿肌力、日常下蹲与站起爆发力",
      instructions: "双脚与肩同宽、脚尖微朝外，臀部向后推并下蹲至大腿接近平行地面，双手前伸保持平衡，用臀腿发力站起。",
      breathing: "下蹲时吸气，用力站起时呼气",
      safety: "膝盖与脚尖方向一致、切勿内夹；可放一张椅子在后方作为安心保险。",
    },
    adv_02: {
      name: "单脚踮脚尖",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "单侧承受全身重量，强度翻倍并大幅提升脚踝稳定度",
      instructions: "轻扶椅背，单脚站立并将另一脚微微离地，支撑脚脚跟尽量垫高至最高点停留 1 秒，再缓慢放下。左右脚各做完算 1 组。",
      breathing: "单脚垫高时呼气，缓慢放下时吸气",
      safety: "手扶稳固椅背避免摇晃，下放时脚跟轻触地面再接下一下。",
    },
    adv_03: {
      name: "后跨弓箭步",
      bodyPart: "下肢与臀部",
      equipment: "徒手（可旁扶椅背）",
      benefit: "同时训练大腿前后侧与动态平衡，后跨比前跨更保护膝盖",
      instructions: "站姿双手插腰，单脚向后跨一大步顺势下蹲，直到双膝皆呈约 90 度（后膝轻悬空不撞地），再用前脚发力推回站姿换边。",
      breathing: "后跨下蹲时吸气，前脚发力推回时呼气",
      safety: "保持躯干挺直、重心落在前脚掌与脚跟，初练可在身旁放椅子轻扶。",
    },
    adv_04: {
      name: "侧弓箭步",
      bodyPart: "下肢与臀部",
      equipment: "徒手",
      benefit: "强化侧向移动能力与臀中肌，预防日常侧滑跌倒",
      instructions: "双脚大幅向侧边跨步，跨出侧膝盖弯曲、臀部后坐，另一腿保持伸直，感受大腿内侧伸展与臀腿发力，推回原位后换边。",
      breathing: "侧跨下坐时吸气，推回站姿时呼气",
      safety: "跨步脚尖朝前，臀部确实往后推坐，避免膝盖过度往前顶。",
    },
    adv_05: {
      name: "单脚臀桥",
      bodyPart: "下肢与臀部",
      equipment: "瑜伽垫",
      benefit: "集中强化单侧臀大肌与腿后侧肌群，稳定骨盆与下背",
      instructions: "仰躺屈膝，将一脚伸直抬起，支撑脚脚跟踩实地面将臀部推高，使肩膀、骨盆与膝盖呈一直线，顶点收紧臀部停留 1 秒后下放。",
      breathing: "臀部推高收紧时呼气，缓慢下放时吸气",
      safety: "避免过度拱腰代偿，专注用支撑侧的臀大肌发力推起。",
    },
    adv_06: {
      name: "跪姿俯卧撑",
      bodyPart: "上肢与背部",
      equipment: "瑜伽垫",
      benefit: "增加自身体重负荷，有效雕塑胸肌、手臂与核心稳定",
      instructions: "在瑜伽垫上双膝着地、双手略宽于肩撑地，头、背、臀、膝呈一直线，核心收紧，屈肘让胸口靠近地面再推起。",
      breathing: "屈肘下降时吸气，推起身体时呼气",
      safety: "手肘与身体夹角约 45 度，不要过度外开造成肩膀压力。",
    },
    adv_07: {
      name: "俯卧超人式",
      bodyPart: "上肢与背部",
      equipment: "瑜伽垫",
      benefit: "对抗重力强化全背竖脊肌与上背线条，改善驼背",
      instructions: "俯卧于瑜伽垫上，双臂弯曲呈 W 字，呼气时同时将胸口、双臂与双腿微微抬离地面，肩胛骨向后夹紧停留 2 秒再放下。",
      breathing: "抬起夹背停留时呼气，轻放回垫面时吸气",
      safety: "视线自然看向下前方地板，不要过度抬头折颈，幅度微微离地即可。",
    },
    adv_08: {
      name: "椅缘撑体",
      bodyPart: "上肢与背部",
      equipment: "靠墙稳固椅子",
      benefit: "紧实手臂后侧与上肢支撑力",
      instructions: "背对稳固的靠墙椅子，双手反撑椅面边缘、臀部离开椅面，屈肘让身体垂直下沉至上手臂接近平行地面，再用力推起。",
      breathing: "身体下沉时吸气，用力推起时呼气",
      safety: "椅子务必靠墙防滑动；膝盖微弯较省力，全程保持肩膀下沉不耸肩。",
    },
    adv_09: {
      name: "标准平板支撑",
      bodyPart: "核心与心肺",
      equipment: "瑜伽垫",
      benefit: "强化全身深层核心肌群与脊椎抗伸展稳定力",
      instructions: "前臂撑地（手肘位于肩膀正下方）、脚尖点地，收紧腹部与臀部让全身呈一直线，维持 30～45 秒。",
      breathing: "保持平稳规律呼吸，切勿憋气撑住",
      safety: "切勿塌腰或臀部翘太高；若下背开始酸痛应立即休息或改回跪姿。",
    },
    adv_10: {
      name: "慢速登山者",
      bodyPart: "核心与心肺",
      equipment: "瑜伽垫",
      benefit: "兼顾深层核心控制与心肺燃脂效率",
      instructions: "双手撑地呈高平板支撑，核心收紧稳定骨盆，轮流将左右膝盖有控制地往前拉向胸口。",
      breathing: "提膝拉向胸口时呼气，放回时吸气",
      safety: "臀部不要上下晃动，手腕若不适可垫厚毛巾或退回仰躺死虫式。",
    },
    expert_01: {
      name: "保加利亚分腿蹲",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "单腿深度强化股四头肌、臀大肌与单脚重心平衡",
      instructions: "背对稳固椅子站立，单脚脚背轻放椅面上，前脚往前跨稳后缓慢下蹲至前大腿接近平行地面，再用前脚臀腿发力推起。左右脚各做完算 1 组。",
      breathing: "缓慢下蹲时吸气，前脚发力站起时呼气",
      safety: "椅子务必靠墙防滑；前膝与脚尖同向不内夹，身旁可扶墙辅助平衡。",
    },
    expert_02: {
      name: "慢放单脚踮脚尖",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子",
      benefit: "强化跟腱韧性、小腿深层离心控制与单脚脚踝稳定",
      instructions: "轻扶椅背单脚站立，垫高至最高点收紧小腿停留 2 秒，再花约 3 秒慢速控制下放脚跟。左右脚各做完算 1 组。",
      breathing: "垫高停留时呼气，慢放 3 秒下降时深吸气",
      safety: "维持躯干直立不驼背，手轻扶椅背保持安全稳定即可。",
    },
    expert_03: {
      name: "后跨弓箭步提膝",
      bodyPart: "下肢与臀部",
      equipment: "徒手",
      benefit: "结合臀腿力量与动态单脚平衡，大幅提升跨步与防跌反应",
      instructions: "站姿单脚向后跨步下蹲呈 90 度，再由前脚发力推起并顺势将后脚膝盖高抬至腰前停留 1 秒。左右边各做完算 1 组。",
      breathing: "后跨下蹲吸气，推起提膝时有力呼气",
      safety: "核心收紧稳定躯干，若平衡感不足可先于身侧放置椅子轻扶。",
    },
    expert_04: {
      name: "滑步侧弓箭步交替",
      bodyPart: "下肢与臀部",
      equipment: "徒手",
      benefit: "强化大腿内外侧肌群弹性、髋关节灵活度与侧向爆发力",
      instructions: "双脚宽站，重心流畅往左侧深蹲坐臀、右腿伸直，再顺势低重心滑移换至右侧深蹲，左右流畅交替控制。",
      breathing: "向两侧坐下时吸气，重心转换推起时呼气",
      safety: "双脚脚掌踩实地面、膝盖对准脚尖方向，切勿勉强过度下压。",
    },
    expert_05: {
      name: "高架单脚臀桥",
      bodyPart: "下肢与臀部",
      equipment: "稳固椅子与瑜伽垫",
      benefit: "加大髋伸幅度与腿后肌群招募，强效保护腰椎与膝后侧",
      instructions: "仰躺于瑜伽垫，单脚脚跟踩在靠墙稳固椅面上、另一脚伸直朝上，臀部发力将骨盆推高呈直线后停留 1 秒再慢放。左右脚各做完算 1 组。",
      breathing: "臀部推高收紧时呼气，缓慢下放时吸气",
      safety: "椅子务必靠墙或抵住家具防滑动，避免用下背硬顶。",
    },
    expert_06: {
      name: "标准俯卧撑",
      bodyPart: "上肢与背部",
      equipment: "瑜伽垫",
      benefit: "全身联动对抗完整体重负荷，雕塑胸肩臂线条与核心张力",
      instructions: "双手略宽于肩撑地、双脚脚尖点地，头肩臀脚呈一直线，核心收紧屈肘下降至胸口接近地面再稳定推起。",
      breathing: "屈肘下降时吸气，用力推起时呼气",
      safety: "手肘夹角约 45 度不外张，切勿塌腰；若手腕不适可改回跪姿俯卧撑。",
    },
    expert_07: {
      name: "超人式 Y-T-W 复合背肌",
      bodyPart: "上肢与背部",
      equipment: "瑜伽垫",
      benefit: "多角度深层启动上背、中下斜方肌与旋转肌袖，打造挺拔仪态",
      instructions: "俯卧垫上微微抬起胸口，双臂依序由前方 Y 字展开成 T 字再向后夹紧成 W 字停留 2 秒，感受整个背部发力收缩后慢放。",
      breathing: "手臂展开夹背停留时呼气，收回放松时吸气",
      safety: "视线保持看向垫面斜前方，不仰头挤压颈椎。",
    },
    expert_08: {
      name: "直腿椅缘撑体",
      bodyPart: "上肢与背部",
      equipment: "靠墙稳固椅子",
      benefit: "双腿伸直大幅提高上肢负荷，深度锻炼三头肌与肩前侧控制力",
      instructions: "背对靠墙椅子双手反撑椅面，双腿完全向前伸直脚跟着地，屈肘垂直下沉至上手臂接近水平再全力推起。",
      breathing: "身体下沉时吸气，推起伸直时呼气",
      safety: "保持肩膀下沉远离耳朵、背部贴近椅缘；肩前不适请立刻微弯膝盖降阶。",
    },
    expert_09: {
      name: "动态平板轮流抬脚",
      bodyPart: "核心与心肺",
      equipment: "瑜伽垫",
      benefit: "在平板抗旋转张力下加入臀腿交替抬起，强效稳固骨盆与核心",
      instructions: "前臂撑地呈标准平板支撑，维持骨盆与腰部完全不动，轮流将左脚与右脚微微抬离地面约 15 厘米并停留 1 秒后放下。",
      breathing: "单脚抬离时呼气，放回垫面时吸气，切勿憋气",
      safety: "抬脚高度不需高，重点在于腰椎不塌陷、臀部不左右摇晃。",
    },
    expert_10: {
      name: "交叉慢速登山者",
      bodyPart: "核心与心肺",
      equipment: "瑜伽垫",
      benefit: "加入旋转轨迹深度启动腹斜肌、核心协调与心肺燃脂",
      instructions: "双手撑地呈高平板支撑，核心收紧，轮流将左膝斜向拉往右手肘、右膝斜向拉往左手肘，速度放慢精准控制。",
      breathing: "交叉提膝扭转时呼气，脚放回时吸气",
      safety: "保持双肩稳定在手腕正上方，手腕酸痛请立即改回仰躺死虫式。",
    },
  },
};

const ROUTINE_TRANSLATIONS: Record<
  "en" | "ja" | "zh-CN",
  Record<string, LocalizedRoutineText>
> = {
  en: {
    warmup_march: {
      title: "March in Place",
      desc: "Swing arms naturally and lift knees gently in place to warm up legs and heart rate.",
      breathing: "Breathe naturally with a relaxed smile",
      equipment: "Bodyweight",
    },
    warmup_shoulder: {
      title: "10 Shoulder Circles",
      desc: "Roll shoulders slowly in big circles 10 times forward and 10 times backward to open your chest.",
      breathing: "Inhale as shoulders lift, exhale as they roll down",
      equipment: "Bodyweight",
    },
    warmup_ankle_leg: {
      title: "Chair Ankle Circles & Light Kicks",
      desc: "Hold a chair lightly, circle each ankle both ways, then do gentle forward leg swings.",
      breathing: "Slow pace, smooth breathing",
      equipment: "Sturdy chair",
    },
    cooldown_calf: {
      title: "Wall Calf Stretch",
      desc: "Hands on a wall in a gentle split stance, press back heel down to stretch the calf (25s each side).",
      breathing: "Inhale deeply, exhale slowly to relax",
      equipment: "Flat wall",
    },
    cooldown_glute: {
      title: "Seated Knee-to-Chest Stretch",
      desc: "Sit on a sturdy chair and gently hug one knee toward your chest to ease hip and back tension (25s each).",
      breathing: "Gently draw knee in as you exhale",
      equipment: "Sturdy chair",
    },
    cooldown_chest: {
      title: "Behind-Back Chest Opener",
      desc: "Stand or sit tall, clasp hands lightly behind your back and reach downward to open chest and shoulders.",
      breathing: "Deep inhale to expand chest, slow exhale to release",
      equipment: "Bodyweight",
    },
  },
  ja: {
    warmup_march: {
      title: "その場で軽く足踏み",
      desc: "腕を自然に振りながらひざを軽く上げ、下半身の血流を促して体を温めます。",
      breathing: "笑顔で自然な深呼吸を続けましょう",
      equipment: "自重",
    },
    warmup_shoulder: {
      title: "肩回し 10回",
      desc: "両肩を前後それぞれゆっくり大きく10回ずつ回し、肩関節をほぐして胸を開きます。",
      breathing: "上げるときに吸い、後ろへ下ろしながら吐きます",
      equipment: "自重",
    },
    warmup_ankle_leg: {
      title: "椅子つかまり足首回し＆軽いキック",
      desc: "背もたれに軽く手を添え、左右の足首を回してから前へ軽く脚を振り出します。",
      breathing: "ゆっくりとしたペースで楽に呼吸",
      equipment: "安定した椅子",
    },
    cooldown_calf: {
      title: "壁つかまりふくらはぎストレッチ",
      desc: "壁に手をつき前後に脚を開き、後ろのかかとを床につけてふくらはぎを伸ばします（左右各25秒）。",
      breathing: "深く吸って、ゆっくり吐きながら筋肉を緩めます",
      equipment: "平らな壁",
    },
    cooldown_glute: {
      title: "座位ひざ抱えお尻ストレッチ",
      desc: "安定した椅子に座り、片ひざを胸の方へ優しく抱えてお尻と腰の張りを和らげます（左右各25秒）。",
      breathing: "息を吐きながら軽く引き寄せましょう",
      equipment: "安定した椅子",
    },
    cooldown_chest: {
      title: "後ろ手組み胸開きストレッチ",
      desc: "背筋を伸ばし、体の後ろで軽く手を組んで下へ伸ばし、胸と肩の前側を心地よく開きます。",
      breathing: "大きく吸って胸を広げ、ゆっくり吐いてリラックス",
      equipment: "自重",
    },
  },
  "zh-CN": {
    warmup_march: {
      title: "原地轻松踏步",
      desc: "双手自然摆动、抬膝原地轻松踏步，唤醒下肢循环与微升体温。",
      breathing: "保持自然微笑深呼吸",
      equipment: "徒手",
    },
    warmup_shoulder: {
      title: "绕肩 10 圈放松",
      desc: "双肩向前、向后各缓慢画大圈 10 圈，润滑肩关节并打开胸口。",
      breathing: "向上吸气、向后下沉呼气",
      equipment: "徒手",
    },
    warmup_ankle_leg: {
      title: "扶椅脚踝转圈与轻微踢腿",
      desc: "双手轻扶椅背，左右脚踝各顺逆时针转圈后，往前轻微踢腿活络膝盖。",
      breathing: "节奏放慢，保持顺畅呼吸",
      equipment: "稳固椅子",
    },
    cooldown_calf: {
      title: "双手扶墙拉伸小腿",
      desc: "双手扶墙呈弓箭步，后脚脚跟踩实地板，感受小腿后侧温和拉伸（左右各 25 秒）。",
      breathing: "深吸气、缓慢呼气放松肌肉",
      equipment: "平整墙面",
    },
    cooldown_glute: {
      title: "坐姿轻轻抱膝拉伸臀部",
      desc: "坐在稳固椅子上，轮流将单膝轻轻抱向胸口，舒缓臀部与下背紧绷（左右各 25 秒）。",
      breathing: "呼气时轻轻往内带一点即可",
      equipment: "稳固椅子",
    },
    cooldown_chest: {
      title: "双手背后互扣扩胸",
      desc: "站姿或坐姿挺胸，双手在背后轻轻互扣向下延伸，打开胸口与肩膀前侧。",
      breathing: "大口吸气扩胸，慢慢呼气放松",
      equipment: "徒手",
    },
  },
};

const THEME_MAP: Record<
  "en" | "ja" | "zh-CN",
  Record<DifficultyTier, Record<DayOfWeek, string>>
> = {
  en: {
    basic: {
      mon: "Lower Body Strength Day",
      tue: "Upper Body & Core Day",
      wed: "Active Recovery Day",
      thu: "Glutes, Legs & Balance Day",
      fri: "Posture & Core Day",
      sat: "Light Full-Body Circuit",
      sun: "Full Rest & Recovery",
    },
    advanced: {
      mon: "Lower Body Power Day",
      tue: "Upper Body & Core Burn",
      wed: "Active Recovery Day",
      thu: "Glutes & Dynamic Balance",
      fri: "Upper Back & Core Day",
      sat: "Full-Body Circuit Challenge",
      sun: "Full Rest & Recovery",
    },
    expert: {
      mon: "Expert Single-Leg Power",
      tue: "Expert Push-Pull & Core",
      wed: "Active Recovery & Cardio",
      thu: "Expert Glutes & Balance",
      fri: "Expert Back & Anti-Rotation",
      sat: "Expert Peak Full-Body Circuit",
      sun: "Full Rest & Recovery",
    },
  },
  ja: {
    basic: {
      mon: "下半身筋力の日",
      tue: "上半身＆体幹の日",
      wed: "アクティブ休養日",
      thu: "お尻・脚＆バランスの日",
      fri: "背筋シャキッと＆体幹の日",
      sat: "全身ライトサーキット",
      sun: "完全休養日",
    },
    advanced: {
      mon: "下半身強化の日",
      tue: "上半身＆体幹燃焼の日",
      wed: "アクティブ休養日",
      thu: "臀腿＆動的バランスの日",
      fri: "背中のライン＆体幹の日",
      sat: "全身サーキット挑戦の日",
      sun: "完全休養日",
    },
    expert: {
      mon: "上級・片脚パワーの日",
      tue: "上級・押引＆体幹の日",
      wed: "積極的リカバリーの日",
      thu: "上級・臀腿＆バランス",
      fri: "上級・背筋＆抗回旋体幹",
      sat: "上級・全身ピーク挑戦",
      sun: "完全休養日",
    },
  },
  "zh-CN": {
    basic: {
      mon: "下肢肌力日",
      tue: "上肢与核心日",
      wed: "动态恢复日",
      thu: "臀腿与平衡日",
      fri: "上背挺拔与核心日",
      sat: "全身轻循环日",
      sun: "完全休息日",
    },
    advanced: {
      mon: "下肢强化日",
      tue: "上肢与核心燃烧日",
      wed: "主动恢复日",
      thu: "臀腿与动态平衡日",
      fri: "上背线条与核心日",
      sat: "全身循环挑战日",
      sun: "完全休息日",
    },
    expert: {
      mon: "高阶下肢爆发与单腿日",
      tue: "高阶上肢推拉与核心日",
      wed: "主动恢复与心肺日",
      thu: "高阶臀腿与动态平衡日",
      fri: "高阶上背挺拔与抗旋核心日",
      sat: "高阶全身循环巅峰挑战日",
      sun: "完全休息日",
    },
  },
};

const EQUIPMENT_MAP: Record<"en" | "ja" | "zh-CN", Record<string, string>> = {
  en: {
    穩固椅子: "Sturdy chair",
    穩固椅子或牆面: "Sturdy chair or wall",
    平整牆面: "Flat wall",
    "穩固椅子或床緣": "Sturdy chair or bed edge",
    瑜珈墊或平坦床面: "Yoga mat or firm bed",
    瑜珈墊: "Yoga mat",
    靠牆穩固椅子: "Sturdy chair against wall",
    穩固椅子與瑜珈墊: "Sturdy chair & yoga mat",
    "無需器材（穿防滑運動鞋或赤腳於安全地面）":
      "No equipment needed (non-slip shoes or safe floor)",
  },
  ja: {
    穩固椅子: "安定した椅子",
    穩固椅子或牆面: "安定した椅子または壁",
    平整牆面: "平らな壁",
    "穩固椅子或床緣": "安定した椅子・ベッド縁",
    瑜珈墊或平坦床面: "ヨガマットまたは布団",
    瑜珈墊: "ヨガマット",
    靠牆穩固椅子: "壁につけた椅子",
    穩固椅子與瑜珈墊: "安定した椅子とマット",
    "無需器材（穿防滑運動鞋或赤腳於安全地面）":
      "器具不要（滑りにくい靴または安全な床）",
  },
  "zh-CN": {
    穩固椅子: "稳固椅子",
    穩固椅子或牆面: "稳固椅子或墙面",
    平整牆面: "平整墙面",
    "穩固椅子或床緣": "稳固椅子或床缘",
    瑜珈墊或平坦床面: "瑜伽垫或平坦床面",
    瑜珈墊: "瑜伽垫",
    靠牆穩固椅子: "靠墙稳固椅子",
    穩固椅子與瑜珈墊: "稳固椅子与瑜伽垫",
    "無需器材（穿防滑運動鞋或赤腳於安全地面）":
      "无需器材（穿防滑运动鞋或赤脚于安全地面）",
  },
};

export function localizeExercise(ex: Exercise, lang: AppLanguage): Exercise {
  if (lang === "zh-TW") return ex;
  const tr = EXERCISE_TRANSLATIONS[lang]?.[ex.id];
  if (!tr) return ex;
  return {
    ...ex,
    name_zh: tr.name,
    body_part_label_zh: tr.bodyPart,
    equipment_zh: tr.equipment,
    benefit_zh: tr.benefit,
    instructions_zh: tr.instructions,
    breathing_cue_zh: tr.breathing,
    safety_tip_zh: tr.safety,
  };
}

export function localizeDayPlan(plan: DayPlan, lang: AppLanguage): DayPlan {
  if (lang === "zh-TW") return plan;
  const theme = THEME_MAP[lang]?.[plan.tier]?.[plan.day] ?? plan.theme_zh;
  const eqMap = EQUIPMENT_MAP[lang] ?? {};

  const recoveryGuide =
    plan.recovery_guide_zh &&
    (plan.mode === "active_recovery"
      ? lang === "en"
        ? "Today is for gentle circulation and recovery! Take a 20–30 minute brisk walk or follow the 6-minute guided warmup & stretch below."
        : lang === "ja"
        ? "今日は関節を休めて回復する日です。20〜30分の軽いウォーキングや下の6分間ストレッチを行いましょう。"
        : "今天让关节休息恢复！建议轻松散步或快走 20～30 分钟，也可点击下方按钮跟练温和热身与拉伸。"
      : lang === "en"
      ? "Muscles grow stronger while you rest! Drink plenty of water, eat quality protein, and get a restful night's sleep."
      : lang === "ja"
      ? "筋肉は休養中に成長します。水分と良質なたんぱく質をしっかり摂り、ゆっくり休んで来週に備えましょう。"
      : "肌肉是在休息时变强壮的！今天请好好放松、多喝温开水、补充优质蛋白质，睡个好觉迎接下周。");

  return {
    ...plan,
    theme_zh: theme,
    required_equipment: plan.required_equipment.map((e) => eqMap[e] ?? e),
    recovery_guide_zh: recoveryGuide ?? plan.recovery_guide_zh,
    items: plan.items.map((item) => ({
      ...item,
      exercise: localizeExercise(item.exercise, lang),
    })),
  };
}

export function localizeWorkoutStep(
  step: WorkoutStep,
  lang: AppLanguage,
  allExercises: Exercise[]
): WorkoutStep {
  if (lang === "zh-TW") return step;

  // 暖身與緩和步驟
  if (step.routine_id) {
    const rt = ROUTINE_TRANSLATIONS[lang]?.[step.routine_id];
    if (rt) {
      return {
        ...step,
        title_zh: rt.title,
        subtitle_zh:
          step.phase === "warmup"
            ? lang === "en"
              ? "Pre-workout warmup・wake up your joints"
              : lang === "ja"
              ? "準備体操・関節をやさしく温める"
              : "训练前热身・让关节温柔暖机"
            : lang === "en"
            ? "Post-workout cooldown・relax tight muscles"
            : lang === "ja"
            ? "整理体操・使った筋肉をほぐす"
            : "运动后舒缓拉伸・放松紧绷肌群",
        equipment_zh: rt.equipment,
        instructions_zh: rt.desc,
        breathing_cue_zh: rt.breathing,
        safety_tip_zh:
          step.phase === "warmup"
            ? lang === "en"
              ? "Move gently and never rush; stop if anything hurts."
              : lang === "ja"
              ? "無理をせずゆっくりと体を温めましょう。"
              : "动作柔和不求快，感受关节微微发热即可。"
            : lang === "en"
            ? "Stretch only to mild tension, never bounce."
            : lang === "ja"
            ? "痛気持ちいい範囲で伸ばし、反動をつけないこと。"
            : "拉伸到“微紧但不刺痛”的程度即可，切勿弹震硬拉。",
      };
    }
  }

  // 組間休息或換邊準備
  if (step.step_type === "rest") {
    const nextEx = step.next_preview_title
      ? allExercises.find((e) => step.next_preview_title?.includes(e.name_zh))
      : undefined;
    const nextExLoc = nextEx ? localizeExercise(nextEx, lang) : null;
    const nextTitle = nextExLoc ? nextExLoc.name_zh : step.next_preview_title;
    const nextEquip = nextExLoc
      ? nextExLoc.equipment_zh
      : step.next_preview_equipment;

    return {
      ...step,
      title_zh:
        lang === "en"
          ? "Rest & Hydrate"
          : lang === "ja"
          ? "セット間休憩"
          : "组间休息",
      subtitle_zh: nextTitle
        ? lang === "en"
          ? `Up next: ${nextTitle}`
          : lang === "ja"
          ? `次の種目：${nextTitle}`
          : `准备下一个动作：${nextTitle}`
        : step.subtitle_zh,
      next_preview_title: nextTitle,
      next_preview_equipment: nextEquip,
      instructions_zh:
        lang === "en"
          ? "Shake out arms and legs, take a small sip of water, and catch your breath."
          : lang === "ja"
          ? "手足を軽くぶらぶらさせ、一口水を飲んで呼吸を整えましょう。"
          : "轻松抖动四肢、喝一小口水，调整呼吸准备下一组。",
      breathing_cue_zh:
        lang === "en"
          ? "Inhale deeply through nose, exhale slowly"
          : lang === "ja"
          ? "鼻から深く吸って、口からゆっくり吐きます"
          : "鼻子深吸气，嘴巴慢呼气放松",
      safety_tip_zh:
        lang === "en"
          ? "Tap +15s Rest if you need a little more time."
          : lang === "ja"
          ? "息が整わない場合は +15秒 を押して休んでください。"
          : "若觉得还没喘过气，可以按 +15 秒多休息一下。",
    };
  }

  if (step.step_type === "side_switch" && step.exercise_id) {
    const ex = allExercises.find((e) => e.id === step.exercise_id);
    const exLoc = ex ? localizeExercise(ex, lang) : null;
    return {
      ...step,
      title_zh:
        lang === "en"
          ? "Switch Sides"
          : lang === "ja"
          ? "反対側へ交代"
          : "换边准备",
      subtitle_zh:
        lang === "en"
          ? "Get ready for the right side"
          : lang === "ja"
          ? "次は右側を行います"
          : "接下来换做右侧",
      side_label:
        lang === "en"
          ? "Switch to Right"
          : lang === "ja"
          ? "右側へ交代"
          : "准备换右侧",
      next_preview_title: exLoc ? `${exLoc.name_zh}` : step.next_preview_title,
      instructions_zh:
        lang === "en"
          ? "Stand steady and get ready to complete the right side."
          : lang === "ja"
          ? "姿勢を整えて右側を始める準備をしましょう。"
          : "站稳或换边就位，准备接着完成右侧次数。",
      breathing_cue_zh:
        lang === "en"
          ? "Keep breathing naturally"
          : lang === "ja"
          ? "息を止めず自然に呼吸"
          : "保持自然呼吸不憋气",
    };
  }

  // 主訓練動作
  if (step.exercise_id) {
    const ex = allExercises.find((e) => e.id === step.exercise_id);
    if (ex) {
      const loc = localizeExercise(ex, lang);
      const setPrefix =
        step.set_index && step.total_sets
          ? lang === "en"
            ? `Set ${step.set_index}/${step.total_sets}`
            : lang === "ja"
            ? `第${step.set_index}/${step.total_sets}セット`
            : `第 ${step.set_index} 组 / 共 ${step.total_sets} 组`
          : step.round_index && step.total_rounds
          ? lang === "en"
            ? `Round ${step.round_index}/${step.total_rounds}`
            : lang === "ja"
            ? `第${step.round_index}/${step.total_rounds}周`
            : `第 ${step.round_index} 轮 / 共 ${step.total_rounds} 轮`
          : "";

      let sideLabel = step.side_label;
      if (step.side_label === "左側") {
        sideLabel =
          lang === "en" ? "Left Side" : lang === "ja" ? "左側" : "左侧";
      } else if (step.side_label === "右側") {
        sideLabel =
          lang === "en" ? "Right Side" : lang === "ja" ? "右側" : "右侧";
      } else if (step.side_label?.includes("左右交替")) {
        sideLabel =
          lang === "en"
            ? `Alternating (${step.target_reps ?? 10} total)`
            : lang === "ja"
            ? `左右交互（計 ${step.target_reps ?? 10} 回）`
            : `左右交替（共 ${step.target_reps ?? 10} 次）`;
      }

      const goalText =
        step.step_type === "exercise_hold"
          ? lang === "en"
            ? `Hold ${step.target_seconds}s`
            : lang === "ja"
            ? `${step.target_seconds}秒キープ`
            : `静态维持 ${step.target_seconds} 秒`
          : lang === "en"
          ? `${step.target_reps ?? 10} reps`
          : lang === "ja"
          ? `目標 ${step.target_reps ?? 10}回`
          : `目标 ${step.target_reps ?? 10} 次`;

      return {
        ...step,
        title_zh: step.is_downgraded
          ? `${loc.name_zh} (${
              lang === "en" ? "Gentle" : lang === "ja" ? "やさしい版" : "保护版"
            })`
          : loc.name_zh,
        subtitle_zh: setPrefix ? `${setPrefix}・${goalText}` : goalText,
        equipment_zh: loc.equipment_zh,
        side_label: sideLabel,
        instructions_zh: loc.instructions_zh,
        breathing_cue_zh: loc.breathing_cue_zh,
    safety_tip_zh: step.safety_tip_zh,
      };
    }
  }

  return step;
}

const BASE_ROUTINES: Array<{
  id: string;
  order_no: number;
  phase: "warmup" | "cooldown";
  duration_sec: number;
  image_path: string;
  zhTw: LocalizedRoutineText;
}> = [
  {
    id: "warmup_march",
    order_no: 1,
    phase: "warmup",
    duration_sec: 60,
    image_path: "/assets/exercises/warmup_march.webp",
    zhTw: {
      title: "原地輕鬆踏步",
      desc: "雙手自然擺動、抬膝原地輕鬆踏步，喚醒下肢循環與微升體溫。",
      breathing: "保持自然微笑深呼吸",
      equipment: "徒手",
    },
  },
  {
    id: "warmup_shoulder",
    order_no: 2,
    phase: "warmup",
    duration_sec: 60,
    image_path: "/assets/exercises/warmup_shoulder.webp",
    zhTw: {
      title: "繞肩 10 圈放鬆",
      desc: "雙肩向前、向後各緩慢畫大圈 10 圈，潤滑肩關節並打開胸口。",
      breathing: "向上吸氣、向後下沉吐氣",
      equipment: "徒手",
    },
  },
  {
    id: "warmup_ankle_leg",
    order_no: 3,
    phase: "warmup",
    duration_sec: 60,
    image_path: "/assets/exercises/warmup_ankle_leg.webp",
    zhTw: {
      title: "扶椅腳踝轉圈與輕微踢腿",
      desc: "雙手輕扶椅背，左右腳踝各順逆時針轉圈後，往前輕微踢腿活絡膝蓋。",
      breathing: "節奏放慢，保持順暢呼吸",
      equipment: "穩固椅子",
    },
  },
  {
    id: "cooldown_calf",
    order_no: 1,
    phase: "cooldown",
    duration_sec: 50,
    image_path: "/assets/exercises/cooldown_calf.webp",
    zhTw: {
      title: "雙手扶牆伸展小腿",
      desc: "雙手扶牆呈弓箭步，後腳腳跟踩實地板，感受小腿後側溫和拉伸（左右各 25 秒）。",
      breathing: "深吸氣、緩慢吐氣放鬆肌肉",
      equipment: "平整牆面",
    },
  },
  {
    id: "cooldown_glute",
    order_no: 2,
    phase: "cooldown",
    duration_sec: 50,
    image_path: "/assets/exercises/cooldown_glute.webp",
    zhTw: {
      title: "坐姿輕輕抱膝伸展臀部",
      desc: "坐在穩固椅子上，輪流將單膝輕輕抱向胸口，舒緩臀部與下背緊繃（左右各 25 秒）。",
      breathing: "吐氣時輕輕往內帶一點即可",
      equipment: "穩固椅子",
    },
  },
  {
    id: "cooldown_chest",
    order_no: 3,
    phase: "cooldown",
    duration_sec: 50,
    image_path: "/assets/exercises/cooldown_chest.webp",
    zhTw: {
      title: "雙手背後互扣擴胸",
      desc: "站姿或坐姿挺胸，雙手在背後輕輕互扣向下延伸，打開胸口與肩膀前側。",
      breathing: "大口吸氣擴胸，慢慢吐氣放鬆",
      equipment: "徒手",
    },
  },
];

export function getLocalizedRoutines(lang: AppLanguage): LibraryRoutineItem[] {
  return BASE_ROUTINES.map((item) => {
    const tr = lang === "zh-TW" ? item.zhTw : ROUTINE_TRANSLATIONS[lang]?.[item.id] ?? item.zhTw;
    const safetyTip =
      item.phase === "warmup"
        ? lang === "en"
          ? "Move gently and never rush; stop if anything hurts."
          : lang === "ja"
          ? "無理をせずゆっくりと体を温めましょう。"
          : lang === "zh-CN"
          ? "动作柔和不求快，感受关节微微发热即可。"
          : "動作柔和不求快，感受關節微微發熱即可。"
        : lang === "en"
        ? "Stretch only to mild tension, never bounce."
        : lang === "ja"
        ? "痛気持ちいい範囲で伸ばし、反動をつけないこと。"
        : lang === "zh-CN"
        ? "拉伸到“微紧但不刺痛”的程度即可，切勿弹震硬拉。"
        : "伸展到「微緊但不刺痛」的程度即可，切勿彈震硬拉。";

    return {
      id: item.id,
      order_no: item.order_no,
      phase: item.phase,
      title: tr.title,
      description: tr.desc,
      breathing_cue: tr.breathing,
      equipment: tr.equipment,
      duration_sec: item.duration_sec,
      safety_tip: safetyTip,
      image_path: item.image_path,
    };
  });
}

export function localizeSideBadge(
  key:
    | "right_active"
    | "left_active"
    | "demo_right"
    | "demo_left"
    | "bird_dog_b"
    | "bird_dog_a"
    | "dead_bug_b"
    | "dead_bug_a"
    | "rev_lunge_r"
    | "rev_lunge_l"
    | "side_lunge_r"
    | "side_lunge_l"
    | "climber_r"
    | "climber_l"
    | "plank_lift_r"
    | "plank_lift_l"
    | "march_r"
    | "march_l"
    | "ankle_r"
    | "ankle_l"
    | "calf_r"
    | "calf_l"
    | "glute_r"
    | "glute_l",
  lang: AppLanguage
): string {
  const table: Record<AppLanguage, Record<typeof key, string>> = {
    "zh-TW": {
      right_active: "右側執行中 ▶",
      left_active: "◀ 左側執行中",
      demo_right: "示範：換右側 ▶",
      demo_left: "◀ 示範：左側",
      bird_dog_b: "交替：左手＋右腳",
      bird_dog_a: "交替：右手＋左腳",
      dead_bug_b: "交替：左腳＋右手",
      dead_bug_a: "交替：右腳＋左手",
      rev_lunge_r: "交替：右腳後跨",
      rev_lunge_l: "交替：左腳後跨",
      side_lunge_r: "交替：向右側跨蹲 ▶",
      side_lunge_l: "◀ 交替：向左側跨蹲",
      climber_r: "交替：提右膝",
      climber_l: "交替：提左膝",
      plank_lift_r: "交替：抬右腳",
      plank_lift_l: "交替：抬左腳",
      march_r: "踏步：抬右膝",
      march_l: "踏步：抬左膝",
      ankle_r: "交替：右腳畫圈踢腿",
      ankle_l: "交替：左腳畫圈踢腿",
      calf_r: "交替：伸展右小腿",
      calf_l: "交替：伸展左小腿",
      glute_r: "交替：抱右膝伸展",
      glute_l: "交替：抱左膝伸展",
    },
    en: {
      right_active: "Right Side ▶",
      left_active: "◀ Left Side",
      demo_right: "Demo: Right ▶",
      demo_left: "◀ Demo: Left",
      bird_dog_b: "Alt: L Arm + R Leg",
      bird_dog_a: "Alt: R Arm + L Leg",
      dead_bug_b: "Alt: L Leg + R Arm",
      dead_bug_a: "Alt: R Leg + L Arm",
      rev_lunge_r: "Alt: Right Step Back",
      rev_lunge_l: "Alt: Left Step Back",
      side_lunge_r: "Alt: Side Lunge Right ▶",
      side_lunge_l: "◀ Alt: Side Lunge Left",
      climber_r: "Alt: Right Knee",
      climber_l: "Alt: Left Knee",
      plank_lift_r: "Alt: Lift Right Leg",
      plank_lift_l: "Alt: Lift Left Leg",
      march_r: "March: Right Knee",
      march_l: "March: Left Knee",
      ankle_r: "Alt: Right Ankle/Kick",
      ankle_l: "Alt: Left Ankle/Kick",
      calf_r: "Alt: Stretch Right Calf",
      calf_l: "Alt: Stretch Left Calf",
      glute_r: "Alt: Hug Right Knee",
      glute_l: "Alt: Hug Left Knee",
    },
    ja: {
      right_active: "右側実施中 ▶",
      left_active: "◀ 左側実施中",
      demo_right: "見本：右側 ▶",
      demo_left: "◀ 見本：左側",
      bird_dog_b: "交互：左手＋右足",
      bird_dog_a: "交互：右手＋左足",
      dead_bug_b: "交互：左足＋右手",
      dead_bug_a: "交互：右足＋左手",
      rev_lunge_r: "交互：右足後ろへ",
      rev_lunge_l: "交互：左足後ろへ",
      side_lunge_r: "交互：右へ踏み出し ▶",
      side_lunge_l: "◀ 交互：左へ踏み出し",
      climber_r: "交互：右ひざ引き",
      climber_l: "交互：左ひざ引き",
      plank_lift_r: "交互：右脚上げ",
      plank_lift_l: "交互：左脚上げ",
      march_r: "足踏み：右ひざ",
      march_l: "足踏み：左ひざ",
      ankle_r: "交互：右足回し",
      ankle_l: "交互：左足回し",
      calf_r: "交互：右ふくらはぎ",
      calf_l: "交互：左ふくらはぎ",
      glute_r: "交互：右ひざ抱え",
      glute_l: "交互：左ひざ抱え",
    },
    "zh-CN": {
      right_active: "右侧执行中 ▶",
      left_active: "◀ 左侧执行中",
      demo_right: "示范：换右侧 ▶",
      demo_left: "◀ 示范：左侧",
      bird_dog_b: "交替：左手＋右脚",
      bird_dog_a: "交替：右手＋左脚",
      dead_bug_b: "交替：左脚＋右手",
      dead_bug_a: "交替：右脚＋左手",
      rev_lunge_r: "交替：右脚后跨",
      rev_lunge_l: "交替：左脚后跨",
      side_lunge_r: "交替：向右侧跨蹲 ▶",
      side_lunge_l: "◀ 交替：向左侧跨蹲",
      climber_r: "交替：提右膝",
      climber_l: "交替：提左膝",
      plank_lift_r: "交替：抬右脚",
      plank_lift_l: "交替：抬左脚",
      march_r: "踏步：抬右膝",
      march_l: "踏步：抬左膝",
      ankle_r: "交替：右脚画圈踢腿",
      ankle_l: "交替：左脚画圈踢腿",
      calf_r: "交替：拉伸右小腿",
      calf_l: "交替：拉伸左小腿",
      glute_r: "交替：抱右膝伸展",
      glute_l: "交替：抱左膝伸展",
    },
  };
  return table[lang][key];
}
