/* Op encyclopedia data for the KononaGames learning site.
   Source of truth: Assets/KononaGames/Game/Ops (152 registered ops) + .claude/agents/ops-commands-expert.md.
   O(name, group, kind, target, description, params[[name,type,default,meaning]], example, tip) */
window.OPS = [];
{
const O = (n, g, k, t, d, p, ex, tip) => window.OPS.push({ n, g, k, t, d, p: p || [], ex, tip: tip || '' });
const F = v => '__F' + v.toFixed(1) + '__';
const E = (op, target, params, extra) => Object.assign({ op, TargetObjectId: target }, params ? { params } : {}, extra || {});

/* ---------- Transform ---------- */
O('SetActive','Transform','sync','object','Shows or hides an object (GameObject.SetActive). In ball-physics levels the change is deferred at least one physics tick so the ball simulation stays in sync; hiding disables the object\'s colliders and ResetLevelObjects restores them.',
 [['active','bool','true','true = show, false = hide'],['delayMs','int','0','Physics levels only: wait this long (in ticks) before applying']],
 E('SetActive','Ball',{active:false}),'Use this (not direct SetActive in code) in physics levels, so the deterministic collider registry stays correct.');
O('SetPosition','Transform','sync','object','Teleports an object to a layout position in K units (= C3 pixels, origin top-left, +y down). Zeroes the ball\'s velocity and syncs its fixed-point position so it does not snap back.',
 [['x','int','0','Layout x in K units'],['y','int','0','Layout y in K units (down is positive)']],
 E('SetPosition','Ball',{x:724,y:550}),'World position = (x × 0.01, −y × 0.01). A 1440×2960 layout centre is x 720, y 1480.');
O('DestroyObject','Transform','sync','object','Unregisters the object from the level and destroys it. It will not come back on round reset.',[],
 E('DestroyObject','Coin_Temp_01'),'Prefer SetActive false for anything that must reappear next round.');
O('SetTimeScale','Transform','sync','none','Sets Unity Time.timeScale (0–10). Slows or speeds every tween, delay and animation. Never reset by level cleanup, so set it back to 1 yourself.',
 [['value','float','1','0 = paused, 1 = normal, 2 = double speed']],E('SetTimeScale','',{value:0.5}));
O('SetAngle','Transform','sync','object','Sets the object\'s rotation instantly. C3 degrees: clockwise is positive.',
 [['angle','float','0','Degrees, clockwise-positive']],E('SetAngle','Arrow_Pointer',{angle:45}));
O('RotateBy','Transform','sync','object','Rotates the object by a relative amount instantly (positive = clockwise).',
 [['degrees','float','0','Degrees to add']],E('RotateBy','Wheel',{degrees:15}));
O('MoveAtAngle','Transform','sync','object','C3 "move at angle" / "move forward": instantly shifts the object a distance along an angle. No physics sync.',
 [['distance','number/expr','0','C3 pixels to move; 0 = nothing happens'],['angle','number/expr','0','0 = right (+x), clockwise'],['useCurrentAngle','bool','false','Move along the object\'s own facing (move forward)']],
 E('MoveAtAngle','Cloud_01',{distance:4,angle:0}));
O('SetPositionToObject','Transform','sync','object','Snaps the target onto another object\'s world position (including z).',
 [['object','string','required','Source id, child path "Root/Child", or a family/type (first instance)'],['imagePoint','int','—','Ignored (kept for C3 compatibility)']],
 E('SetPositionToObject','Shield',{object:'Build_Scene/Object3/Target'}));
O('SetPositionConstraint','Transform','sync','object','Pins the target to follow another object (Unity PositionConstraint on X/Y). Removed by ResetLevelObjects unless keepOnReset.',
 [['object','string','required','Object to follow (not itself or its child)'],['preserveOffset','bool','false','Keep the current gap'],['offsetX / offsetY','int','0','Extra offset in K units'],['keepOnReset','bool','false','Survive ResetLevelObjects'],['remove','bool','false','true = detach instead']],
 E('SetPositionConstraint','Coin_Label',{object:'Coin_Icon',offsetX:0,offsetY:-60}));
O('RotateToward','Transform','sync','object','Turns the object a limited step toward an angle or a point. Meant to run every frame (TickEvents).',
 [['degrees','number/expr','0','Maximum step this call'],['mode','string','"angle"','"angle" or "position"'],['angle','number/expr','—','Target angle (mode angle)'],['x / y','number/expr','—','Target point (mode position)']],
 E('RotateToward','Cannon',{degrees:3,mode:'position',x:'Ball.X',y:'Ball.Y'}));

/* ---------- Physics ---------- */
O('AddForce','Physics','sync','object','Launches the ball. In deterministic levels it adds an impulse to the fixed-point ball body; otherwise it resets the Rigidbody2D velocity and adds an impulse. Records strength/angle for the round report.',
 [['strength','float / float range','100','Impulse size; ranges like [7.0, 10.0] pick a random value'],['angle','float / float range','0','0 = down, 90 = right, 180 = up'],['ignoreSimValues','bool','false','Ignore dev launch overrides / scripted launch sequences']],
 E('AddForce','Ball',{strength:[F(7),F(10)],angle:[F(150),F(210)]}),'Use FLOAT ranges ([7.0, 10.0]). An int range [7, 10] is ignored by float params and falls back to the default.');
O('SetRigidBody','Physics','sync','object','Turns the ball simulation on/off (or a normal Rigidbody2D Dynamic/Kinematic).',
 [['enabled','bool','true','Simulate or freeze'],['mass','float','1','Rigidbody2D mass (ignored for the deterministic ball)']],
 E('SetRigidBody','Ball',{enabled:true,mass:1}));
O('SetPhysics','Physics','sync','object','Enables or disables the first collider on the object. Deferred one tick in physics levels; restored on reset.',
 [['enable','bool','true','Collider on/off']],E('SetPhysics','Peg_Regular_A_04',{enable:false}));
O('ExpandTriggerZone','Physics','sync','object','Grows a temporary circular trigger around a peg (explosion-style) with a visible ring, then cleans up. Needs a CircleCollider2D + collision detector.',
 [['radius','float','6','Final radius (world units)'],['duration','int ms','1000','Growth time (OutQuad)']],
 E('ExpandTriggerZone','Peg_Ability_Explosion_01',{radius:4,duration:600}));

/* ---------- Tweens ---------- */
const tw = [['duration','int ms','1000','Tween length (must be > 0)'],['delay','int ms','0','Wait before starting'],['ease','string','"linear"','e.g. easeoutback, easeinoutsine, easeoutbounce'],['tag','string','—','Global DOTween id: used by TweenStop/Pause/Resume and tween_finished listeners'],['onCompleteFunction','string','—','Linkage function to queue when done ($self = tweened object)'],['wait / BlocksExecution','bool','true','Block the rest of the batch until finished (BlocksExecution wins if present)']];
O('DoMove','Tweens','async','object','Smoothly moves an object to a layout position, or onto another object (plus offset).',
 [['x / y','int','—','Destination in K units'],['targetId','string','—','Or: move onto this object (id or child path)'],['offsetX / offsetY','int','0','Offset from targetId in K units']].concat(tw),
 E('DoMove','Shield',{targetId:'Build_Scene/Object2/Target',duration:450,ease:'easeoutback',wait:false}),'Tweens BLOCK by default. Add "wait": false when the next ops should run straight away.');
O('DoRotate','Tweens','async','object','Smoothly rotates to an absolute angle (shortest path) or by a relative amount.',
 [['angle','float','0','C3 degrees, clockwise'],['relative','bool','false','Add to current rotation instead']].concat(tw),
 E('DoRotate','Wheel',{angle:360,relative:true,duration:1200,ease:'easeinoutsine',tag:'wheelSpin'}));
O('DoScale','Tweens','async','object','Smoothly scales an object. "scale" sets both axes; scaleX/scaleY set one each; relative multiplies.',
 [['scale','float','1','Uniform scale (used when scaleX absent)'],['scaleX / scaleY','float','1','Per-axis scale'],['relative','bool','false','Multiply current scale']].concat(tw),
 E('DoScale','Reward_Icon',{scale:1.2,duration:150,ease:'easeoutquad',wait:true}));
O('TweenAnimatorFloat','Tweens','async','object','Tweens an Animator float parameter (e.g. a fill amount driven by a blend tree).',
 [['param','string','required','Animator float name'],['to','float','0','Target value'],['duration','int ms','1000','≤ 0 sets instantly'],['ease','string','linear','linear, sine, quad, cubic, quart, expo, back, bounce variants'],['BlocksExecution','bool','false','Wait for the tween (note: default false here)']],
 E('TweenAnimatorFloat','Energy_Bar',{param:'Fill',to:0.75,duration:400,ease:'easeoutquad'}));
O('TweenStop','Tweens','sync','none','Kills every tween with a tag. complete: true jumps to the end and fires its completion (onCompleteFunction + tween_finished).',
 [['tag','string','required','Tween tag'],['complete','bool','false','Finish instead of freezing']],E('TweenStop','',{tag:'wheelSpin',complete:true}));
O('TweenPause','Tweens','sync','none','Pauses tagged tweens. A blocking tween that is paused keeps its batch waiting.',[['tag','string','required','Tween tag']],E('TweenPause','',{tag:'wheelSpin'}));
O('TweenResume','Tweens','sync','none','Resumes tagged tweens.',[['tag','string','required','Tween tag']],E('TweenResume','',{tag:'wheelSpin'}));

/* ---------- Animation ---------- */
O('PlayAnimation','Animation','sync','object','The main animation op. Drives the first active Animator on the object: fires a trigger, sets Animator parameters by name, or applies a JSON payload. Can call a function when the clip ends.',
 [['trigger','string / {payload}','—','Trigger name, or a payload like {"Phase":3} that sets Animator params'],['<AnimatorParam>','any','—','Any param whose name matches an Animator parameter is set directly (Int/Float/Bool/Trigger)'],['tweenDuration','float','0','Tween float params over this time'],['animationFlag','string','—','Wait for this TrackedAnimatorState flag instead of clip length'],['onCompleteFunction','string','—','Function queued when the clip ends ($self = this object)'],['Size','int','0','Flower peg (Ability_Flower) OnCollide in ball-sim levels: picks the clip']],
 E('PlayAnimation','Pillar',{trigger:'PhaseShift',animationFlag:'PhaseShiftComplete',onCompleteFunction:'OnPillarPhaseShifted'}),'This replaces WaitForAnimation: use animationFlag + onCompleteFunction for "do X after the clip".');
O('WaitForAnimation','Animation','async','opt','DEPRECATED. Waited for an AnimationEventBus flag. Only TransitionCommand publishes those now, so waiting on a normal object never finishes.',
 [['animationFlag','string','—','Flag to wait for'],['BlocksExecution','bool','false','Block the batch'],['operations','op list','—','Ops to run afterwards (no $self/$peer)']],
 E('WaitForAnimation','',{animationFlag:'IntroDone',operations:[]}),'Do not use in new content. Use PlayAnimation + animationFlag + onCompleteFunction.');
O('ResetAnimator','Animation','sync','object','Rebinds the Animator and snaps it to its default state.',[],E('ResetAnimator','Bucket_1_Attack'));

/* ---------- Timing & signals ---------- */
O('Delay','Timing','async','none','Pauses the rest of this batch. In ball-physics levels it is converted to "run the rest on a future physics frame", so timing is deterministic.',
 [['ms','int / range / expr','0','Milliseconds (scaled time)']],E('Delay','',{ms:500}));
O('StartTimer','Timing','sync','none','Starts (or restarts) a timer declared in linkage "Timers". Its onComplete ops run when it ends. Reset by RoundEnd and ResetLevelObjects.',
 [['timerId','string','required','Timer id from LinkageData.Timers']],E('StartTimer','',{timerId:'disappear_timer'}));
O('Signal','Signals','sync','none','Broadcasts a named signal: wakes every WaitForSignal on that tag and queues every SignalListeners entry for it. Not buffered — nobody listening means nothing happens.',
 [['tag','string','required','Signal name (case-insensitive)']],E('Signal','',{tag:'BallReady'}));
O('WaitForSignal','Signals','async','none','Blocks this batch until a Signal with this tag fires (or the timeout passes).',
 [['tag','string','required','Signal name'],['timeout','float seconds','0','0 = wait forever']],E('WaitForSignal','',{tag:'BallReady',timeout:5}));

/* ---------- Windows & rewards ---------- */
O('OpenWindow','Windows','async','none','Opens a pop-up window prefab from an asset bundle. Returns once the window is shown (not when closed). The bundle must already be loaded — LevelLoadCommand pre-collects windowUrl params.',
 [['windowUrl','string','one required','Bundle URL'],['bundleName','string','—','Or: manifest bundle name'],['config','JSON string','—','Passed to the window as ConfigJson']],
 E('OpenWindow','',{windowUrl:'https://cdn.example/windows/soundsettings.bundle'}));
O('OpenMinigame','Windows','async','none','Opens the slots-style minigame window (steal / hack etc.) with a config, then runs onComplete after the player collects. Can download its bundle.',
 [['windowUrl','string','required','Minigame bundle'],['config','JSON / expr','—','SlotsConfig; "@VarName" placeholders are filled from LevelProgress'],['seed','int','0','Same seed + same config = same result; 0 = pick one at start'],['betMultiplier','int','-1','-1 = random from the pool, else used as-is'],['chargeLevel','int','0','Drives the charge multiplier; 0 = no charge'],['levelIndex','int','0','Sets the "Index" param on the slots animator'],['preplacedMin','int','2','Fewest cells placed before the first spin'],['preplacedMax','int','4','Most cells placed before the first spin'],['baseRespinCount','int','3','Respins per round'],['hardPositionCount','int','1','Hard cells on the board'],['easyProbability','float','0.6','Hit chance on easy cells'],['hardProbability','float','0.15','Hit chance on hard cells'],['multiplierChance','float','0.2','Chance a hit is a multiplier (featureMultipliers)'],['jackpotChance','float','0.05','Chance any hit becomes a jackpot (featureJackpots)'],['jackpotMajorChance','float','0.3','Of jackpot hits, chance it is major'],['jackpotGrandChance','float','0.05','Of jackpot hits, chance it is grand (rest are minor)'],['jackpotMinorValue','int','1000','Minor jackpot value'],['jackpotMajorValue','int','3000','Major jackpot value'],['jackpotGrandValue','int','10000','Grand jackpot value'],['fillRowsRequiredCount','int','3','Rows to fill for the bonus (featureFillRowsToWin)'],['fillRowsScReward','int','300','Bonus for filling the rows'],['featureFullBoardBonus','bool','true','Bonus when all 12 cells lock'],['fullBoardBonusReward','int','500','Full-board bonus value'],['allowSpinSkip','bool','false','Tap mid-spin skips the reel animation'],['animMinReelLoops','int','1','Fewest reel loops per spin'],['animMaxSpinTime','float s','1.5','Spin time of the bottom reel'],['animReelStagger','float s','0.1','Gap between reels landing'],['animLandDuration','float s','0.5','Pause after all cells land'],['featureMultipliers','bool','false','Turn on multiplier cells'],['featureAdjacencySum','bool','false','Turn on the adjacency bonus'],['adjacencyBonusCellCount','int','3','Cells needed for the adjacency bonus'],['featureJackpots','bool','false','Turn on jackpots'],['featureExtraSpins','bool','false','Turn on extra spins'],['featureFillRowsToWin','bool','false','Turn on the fill-rows bonus'],['featurePresetPrize','bool','false','Turn on pre-set prize positions'],['featureStartingBigMultiplied','bool','false','Start with a big multiplied cell'],['featureStartingBigSpecial','bool','false','Start with a big special cell'],['onComplete','op list','—','Runs after collect'],['onCrashSave','op list','—','Crash-recovery save ops'],['resumeState','expr','—','JSON state to resume']],
 E('OpenMinigame','',{windowUrl:'https://cdn.example/windows/steal.bundle',config:'StealConfigJSON.AsCompactString()',onComplete:[E('CallFunction','',{name:'AfterSteal'})]}));
O('CloseWindow','Windows','sync','none','Closes the top-most window.',[],E('CloseWindow',''));
O('ShowRewardSummary','Rewards','async','none','Shows the reward summary popup; each reward can fly to a target and call a function on landing. If every amount is ≤ 0 the popup never opens and onComplete never runs.',
 [['windowUrl','string','required','Popup bundle'],['rewards','JSON string / {"items":[…]}','required','Items: index, amount, multiplier, target, onLandFunction'],['tapMode','int','2','0 none, 1 auto, 2 tap to collect'],['tapTime','float s','2','Auto-collect delay'],['onComplete','op list','—','After the popup closes'],['onCompleteFunction','string','—','Function to call after']],
 E('ShowRewardSummary','',{windowUrl:'https://cdn.example/windows/rewardsummary.bundle',rewards:'{"items":[{"index":0,"amount":"@tmp_coinsWon","target":"Coin_Counter","onLandFunction":"RefreshCoins"}]}',onCompleteFunction:'AfterRewards'}));
O('PlayRewardFly','Rewards','sync','object','Spawns the coin/reward "fly" effect from one place to another using a RewardFlyManager on the target. Fire-and-forget.',
 [['fromObjectId / toObjectId','string','target','Start and end objects ($self/$peer/id/child path)'],['count','int','prefab','Number of rewards'],['duration','float s','prefab','Delay before the cash-out starts (not flight time)'],['stagger','float','prefab','Gap between rewards'],['cashoutMaxTime','float s','0','Cap first→last launch'],['textVariable','string','—','LevelProgress key shown on the cloud'],['onFirstCoinHitFunction / onLastCoinHitFunction','string','—','Functions on first/last arrival'],['delay','float s','0','Wait before spawning'],['fromX / fromY / fromZ','float','target','Start position when there is no fromObjectId (Z also offsets an object)'],['toX / toY / toZ','float','target','End position when there is no toObjectId'],['rewardKey','string','prefab','Which reward prefab to spawn (e.g. coin)'],['spreadRadius','float','prefab','Cloud radius'],['flyToCloudMin / flyToCloudMax','float s','prefab','Spawn → cloud flight time (random in range)'],['cashoutFlyMin / cashoutFlyMax','float s','prefab','Cloud → target flight time (random in range)'],['targetIsMoving','bool','prefab','Home on the target\'s live position (e.g. the ball)'],['cloudCenterObjectId','string','prefab','Gather the cloud on this object instead'],['cloudCenterZ','float','—','Z for cloudCenterObjectId'],['CloudCenterHeight','float','prefab','Cloud centre local Y'],['spawnPointX / spawnPointY','float','prefab','Spawn point local X / Y'],['sortingOrder','int','0','Sorting order offset']],
 E('PlayRewardFly','RewardFX',{fromObjectId:'$peer',toObjectId:'Coin_Counter',count:12,onLastCoinHitFunction:'RefreshCoins'}));

/* ---------- Audio ---------- */
O('PlayAudio','Audio','sync','none','Plays a sound from the audio catalog (group + sound). Legacy modes play from audioSetId or a raw audioUrl.',
 [['sound','string','—','Catalog sound name'],['group','string','—','Catalog group'],['volume','float','1','Multiplier (on the sound path)'],['pitch','float','sound','≤ 0 = sound\'s own'],['index / indexKey','int / key','-1','Variant index or LevelProgress key; -1 random'],['loop','bool','false','Loop'],['channel / tag / priority','—','—','Routing and stopping'],['audioSetId','string','—','Legacy: AudioClipSetBundle, needs indexKey'],['audioUrl','string','—','Legacy: one AudioClipBundle; volume replaces the bundle\'s']],
 E('PlayAudio','',{group:'pegs',sound:'peg_hit',volume:0.8}));
O('PlayMusic','Audio','sync','none','Plays a music track with crossfade. The same track again does nothing.',
 [['group / sound','string','—','Track'],['crossfadeMs','int','-1','-1 = profile default'],['volume','float','1','Volume']],E('PlayMusic','',{group:'music',sound:'inca_machine',crossfadeMs:800}));
O('StopMusic','Audio','sync','none','Stops the music.',[['fadeMs','int','-1','-1 = profile crossfade']],E('StopMusic','',{fadeMs:500}));
O('StopAudio','Audio','sync','none','Stops a sound, everything with a tag, or a whole channel ("all" = everything including music).',
 [['sound / group','string','—','Stop one sound (group optional)'],['tag','string','—','Or stop a tag'],['channel','string','—','Or a channel / "all"'],['fadeMs','int','0','Fade out']],E('StopAudio','',{tag:'spinLoop',fadeMs:200}));
O('SetChannelVolume','Audio','sync','none','Sets a channel volume. This is a PLAYER SETTING saved on the device.',
 [['channel','string','required','Master/Music/SFX/UI/Voice/Ambient'],['volume','float','1','0..1']],E('SetChannelVolume','',{channel:'Music',volume:0.6}),'For in-game ducking use FadeChannel instead.');
O('MuteChannel','Audio','sync','none','Mutes/unmutes/toggles a channel. Saved on the device.',
 [['channel','string','required','Channel'],['mode','string','"mute"','mute / unmute / toggle']],E('MuteChannel','',{channel:'SFX',mode:'toggle'}));
O('FadeChannel','Audio','sync','none','Runtime-only channel fade (reset on teardown). Use for gameplay ducking.',
 [['channel','string','required','Channel'],['volume','float','1','Target'],['durationMs','int','0','Fade time']],E('FadeChannel','',{channel:'Music',volume:0.3,durationMs:300}));
O('SetAudioScene','Audio','sync','none','Declares the soundscape: music + ambient beds. Same = continue, different = crossfade, "" or "none" = silence, missing key = leave alone. Put one in every level\'s start.',
 [['scene','string','—','Audio catalog scene: supplies music, ambient, fadeMs and volumes; params on the op win'],['music','"group/sound"','—','Music track'],['ambient','comma list','—','Looping beds'],['fadeMs','int','-1','Crossfade'],['musicVolume / ambientVolume','float','—','Volumes']],
 E('SetAudioScene','',{music:'music/inca_machine',ambient:'amb/jungle_birds'}));
O('SetAudioVersion','Audio','sync','none','Chooses a version/variant of the audio set; persists into later levels. (Its bundleUrl is no longer used — audio comes from catalog packs.)',
 [['version','string','—','Version name, or "random"'],['versionIsExpression','bool','false','Evaluate version'],['group','string','—','Limit to a group']],E('SetAudioVersion','',{version:'random'}));

/* ---------- Feedback & text ---------- */
O('PlayHaptic','Feedback','sync','none','Phone vibration pattern through HapticService (50 ms throttle).',
 [['pattern','string','required','HapticPattern name'],['intensity','string','"mid"','low / mid / high']],E('PlayHaptic','',{pattern:'Light',intensity:'low'}));
O('Vibrate','Feedback','sync','none','C3 Browser vibrate: raw device vibration (bypasses HapticService).',[['duration','int ms','200','Android only; elsewhere default length']],E('Vibrate','',{duration:120}));
O('PlayCameraShake','Feedback','sync','opt','Shakes the camera using a CameraShake component. Omitted params keep the profile\'s values.',
 [['shakeObject','string','—','Object holding CameraShake (else target, else first active)'],['profile','int','-1','Profile index'],['camera','string','component','Camera GameObject to shake'],['duration','ms','profile','Length'],['smoothness','0..1','profile','0 jittery, 1 sway'],['moveIntensity','C3 px','profile','Position shake'],['rotateIntensity','deg','profile','Rotation shake'],['zoomFix','bool','—','Zoom in to hide edges'],['seed','int','—','Same seed = same shake']],
 E('PlayCameraShake','',{duration:300,moveIntensity:12,rotateIntensity:1.5}));
O('StopCameraShake','Feedback','sync','opt','Stops the shake and snaps the camera back.',[['shakeObject','string','—','Same lookup as PlayCameraShake']],E('StopCameraShake',''));
O('SetVideoStage','Feedback','sync','object','Controls a stage video (LevelObjectStageVideo): phase, damaged look, pause/stop, completion function.',
 [['Phase','int','—','Video phase 0..Max'],['IsDamaged','int/bool','—','Damaged variant'],['Pause','int/bool','—','Freeze/resume'],['Stop','int/bool','—','Stop decoder / replay idle'],['value / trigger','string','—','Or a {…} payload with the same keys'],['onCompleteFunction','string','—','Queued function when done']],
 E('SetVideoStage','Build_Pillar_Video',{Phase:'inca.build.pillar.upgrade.current',onCompleteFunction:'OnPillarVideoDone'}));
O('SetText','Text & UI','sync','object','Writes text into the object\'s TMP text. Can format LevelProgress / wallet values, evaluate an expression, or count up a number.',
 [['text','string','required','Text, "{0} coins" pattern, or expression'],['variables','newline list','—','LevelProgress keys or wallet.<key> for {0},{1}…'],['evaluateExpression','bool','false','Treat text as an expression'],['abbreviate','bool','false','1000 → 1K'],['duration','float s','0','> 0 = count-up mode'],['startValue / endValue / useFloat','—','—','Count-up range'],['textIndex / textComponentIndex','int','0','Which text component (textComponentIndex wins)'],['countDuration','float s','0','> 0 = count from the numbers shown now to the new ones'],['countUpOnly','bool','false','With countDuration: snap instead when a number goes down']],
 E('SetText','EnergyText',{text:'Wallet.Energy',evaluateExpression:true}),'Without "variables", text containing & + - * / ( . " is evaluated as an expression. Quote literals.');
O('RefreshLevelParamText','Text & UI','sync','object','Re-renders a LevelProgressTextFormatter (text bound to progress keys). Note the odd name: the class is RefreshLevelProgressTextOp.',[],E('RefreshLevelParamText','Score_Label'));
O('SetAuraProgress','Text & UI','sync','object','Updates the ball\'s aura (AuraActivation) from touched / total.',
 [['touched','int','0','≤ 0 turns aura off'],['total','int','1','Total needed']],E('SetAuraProgress','Ball',{touched:'tmp_pegsHitAmount',total:10}));
O('RefreshWalletDisplay','Text & UI','sync','none','INERT — kept for old content. Use SetText with Wallet.* instead.',[['key','string','—','Unused']],E('RefreshWalletDisplay','',{key:'Coins'}));
O('UpgradeMilestoneSetup','Text & UI','sync','object','Builds the Upgrade Milestone bar and restores its progress without animation (UpgradeMilestone component on the target or its children).',
 [['totalSteps','int/expr','10','Steps to fill the bar'],['step','int/expr','0','Current step (use the saved value)'],['milestoneCount','int/expr','0','Number of milestones'],['point1..N','int/expr','0','Step each milestone sits on']],
 E('UpgradeMilestoneSetup','Milestone_Bar',{totalSteps:12,step:'inca.build.upgrades.done',milestoneCount:3,point1:4,point2:8,point3:12}));
O('UpgradeMilestoneFill','Text & UI','sync','object','Fills the Upgrade Milestone bar by one step, animated.',[],E('UpgradeMilestoneFill','Milestone_Bar'));

/* ---------- Level flow ---------- */
O('LoadLevel','Level flow','async','none','Loads another level (does not clean the old one itself). Accepts area targets like @area.build.',
 [['levelId','string','required','Literal id or @area.machine / @area.build / @nextArea.machine / @Inca.build'],['mode','string','—','Mode_ family to activate (e.g. Build, Attack)'],['carryVariables','comma list','—','LevelProgress keys to copy into the new level']],
 E('LoadLevel','',{levelId:'@area.build',mode:'Build',carryVariables:'BetMultiplier'}));
O('UnloadLevel','Level flow','sync','none','Runs LevelCleanCommand (uploads progress, destroys the level). Later ops in the batch have no level.',[],E('UnloadLevel',''),'Make it the last op of its event (or follow with LoadLevel).');
O('Transition','Level flow','async','none','Covers the screen with a transition object, swaps level behind it, then plays the exit animation. The polished way to change screen.',
 [['transitionObjectId','string','—','Overlay object (or use TargetObjectId)'],['nextLevelId','string','required','Destination (area targets OK)'],['enterAnimFlag','string','—','Flag that ends the enter animation'],['exitAnimTrigger / exitAnimFlag','string','—','Exit animation trigger and end flag'],['nextMode','string','—','Mode for the new level'],['carryVariables','comma list','—','Keys to carry']],
 E('Transition','',{transitionObjectId:'Transition_Overlay',nextLevelId:'@area.machine',exitAnimTrigger:'Exit'}));
O('RestartLayout','Level flow','sync','none','C3 restart-layout. Identical to ResetLevelObjects (no reload).',[],E('RestartLayout',''));
O('RoundEnd','Level flow','sync','opt','Closes the round: records the round report, increments the round number, runs RoundStart recordings, stops timers and uploads changed progress in the background.',
 [['(TargetObjectId)','—','—','The bucket that ended the round (used for analytics)']],E('RoundEnd','Bucket_1_Attack'));
O('LevelEnd','Level flow','sync','none','Resets LevelState: round 1, clears event counts, re-arms rules, restores the progress snapshot. Does not reset objects.',[],E('LevelEnd',''));
O('AdvanceArea','Area & player','async','none','Moves the player to the next area in the manifest (raises player level, loads its machine). Tears down the level.',[],E('AdvanceArea',''),'Last op of its event.');
O('PrepareNextArea','Area & player','async','none','Pre-downloads the next area\'s machine.',[['wait','bool','false','Wait for it']],E('PrepareNextArea','',{wait:false}));
O('SetProgression','Area & player','sync','none','Raises the area progression counter (never lowers it).',[['value','int/expr','0','New value'],['areaId','string','current','Area']],E('SetProgression','',{value:'Area.Progression + 1'}));
O('ResetAreaProgression','Area & player','sync','none','Sets an area\'s progression to 0 and uploads.',[['areaId / value','string','current','Area or "@nextArea" (value is an alias)']],E('ResetAreaProgression','',{areaId:'@nextArea'}));
O('ResetProgression','Area & player','async','none','TEST BUILDS ONLY: deletes server progress and reloads.',[['scope / value','string','current','"all" or current (value is an alias)'],['reloadLevelId','string','@area.machine','Where to go after']],E('ResetProgression','',{scope:'all'}));
O('SetPlayerLevel','Area & player','sync','none','Raises the player level (never lowers it); pushes to server; may start downloading the next area.',[['value','int/expr','required','e.g. "User.Level + 1"']],E('SetPlayerLevel','',{value:'User.Level + 1'}));

/* ---------- Reset ---------- */
O('ResetLevelObjects','Reset','sync','none','The round reset. Clears triggerOnce, timers, collections and touch state, re-enables pegs, then puts every object back to its layout transform, instance variables, active state, physics and animator default. skipReset objects are left alone.',[],E('ResetLevelObjects',''),'Objects hidden by Intro stay hidden through resets.');
O('ResetObject','Reset','sync','object','Resets one object (transform, active, physics, animators). Does not re-seed instance variables or clear timers/collections.',[],E('ResetObject','Bumper_Regular_01'));

/* ---------- Interaction ---------- */
O('SetClickable','Interaction','sync','object','Turns click detection (and its collider) on or off.',[['enable / value','bool','true','On/off (value is an alias)']],E('SetClickable','Launch_Button',{enable:false}));
O('SetDraggable','Interaction','sync','object','Turns dragging on or off. Needs a draggable property. Disabling mid-drag drops the object.',[['enable / value','bool','true','On/off (value is an alias)']],E('SetDraggable','Block_01',{enable:true}));
O('ForceDrop','Interaction','sync','object','Ends an in-progress drag (fires OnDrop).',[],E('ForceDrop','Block_01'));

/* ---------- Variables ---------- */
O('VariableAction','Variables','sync','none','Sets, adds to or subtracts from a LevelProgress variable. Non-tmp_ writes wake ConditionalLevelProgress watchers and schedule a 1-second debounced server upload.',
 [['path','string','required','Variable key, e.g. "score" or "inca.build.pillar.upgrade.current"'],['verb','string','"set"','set / add / subtract'],['value','any / expr','—','Number, bool, expression, or quoted string "\\"text\\""']],
 E('VariableAction','',{path:'score',verb:'add',value:'tmp_bonus * 2'}),'Variables starting tmp_ are never uploaded. To store a literal string, wrap it in quotes: "\\"Hello\\"".');
O('ConditionalLevelProgress','Variables','sync','none','Registers a fire-once WATCHER: runs operations the first time a variable passes a threshold (now or after any later VariableAction). Not an if/else.',
 [['path','string','required','Variable'],['comparator','string','"eq"','eq, neq, gt, gte, lt, lte'],['threshold','number','—','Compared as int'],['operations','op list','—','Runs once'],['elseOperations','op list','—','Stored but NEVER run'],['source','string','live','"server" = progress as saved at load']],
 E('ConditionalLevelProgress','',{path:'score',comparator:'gte',threshold:3,operations:[E('SetActive','Reward_Unlocked',{active:true})]}),'For if/else use Condition.');
O('SetInstanceVariable','Variables','sync','object','Sets a per-object instance variable (C3 instance variable).',[['name','string','required','Variable'],['value','any','required','Value or expression']],E('SetInstanceVariable','Peg_Regular_A_01',{name:'hits',value:0}));
O('AddInstanceVariable','Variables','sync','object','Adds to a per-object instance variable.',[['name','string','required','Variable'],['value','number/expr','0','Delta']],E('AddInstanceVariable','$peer',{name:'hits',value:1}));

/* ---------- Collections ---------- */
O('AddToCollection','Collections','sync','object','Adds the object to a named runtime list (deduped by default).',[['collectionId','string','required','List name'],['allowDuplicates','bool','false','Allow repeats']],E('AddToCollection','$peer',{collectionId:'HitPegsCollection'}));
O('ResetCollection','Collections','sync','none','Empties one collection.',[['collectionId','string','required','List name']],E('ResetCollection','',{collectionId:'HitPegsCollection'}));
O('CollectionConditional','Collections','async','opt','Branch on whether an object is in a collection (blocks while the branch runs).',
 [['collectionId','string','required','List'],['operations','op list','—','If in the list'],['elseOperations','op list','—','If not']],
 E('CollectionConditional','Bumper_Regular_01',{collectionId:'hit_bumpers',operations:[E('SetActive','Bumper_Regular_01',{active:false})],elseOperations:[E('AddToCollection','Bumper_Regular_01',{collectionId:'hit_bumpers'})]}));
O('SaveCollectionState','Collections','sync','none','Saves a collection as a JSON id array into a LevelProgress variable.',[['collectionId','string','required','List'],['variableName','string','required','Where to save']],E('SaveCollectionState','',{collectionId:'HitPegsCollection',variableName:'savedHitPegs'}));
O('LoadCollectionState','Collections','sync','none','Restores a saved collection and shows (or "disappears") its members — used to persist state across transitions.',
 [['variableName','string','required','Saved variable'],['collectionId','string','required','List'],['setActive','bool','true','true = show; false = play OnDisappear and drop physics']],E('LoadCollectionState','',{variableName:'savedHitPegs',collectionId:'HitPegsCollection',setActive:false}));

/* ---------- Control flow ---------- */
O('Condition','Control flow','async','none','If / else. Evaluates a condition object and runs operations or elseOperations inline (keeps $self, $peer and picks).',
 [['condition','object','always','kind: always, compare, between, bool, time, isnan, collectioncount, isTouching, isDragging, and, or, not'],['operations','op list','—','When true'],['elseOperations','op list','—','When false']],
 E('Condition','',{condition:{kind:'compare',path:'score',comparator:'gte',value:3},operations:[E('PlayAudio','',{sound:'win'})],elseOperations:[E('PlayAudio','',{sound:'locked'})]}));
O('If','Control flow','async','none','Legacy alias of Condition. Use "Condition" in new content.',[['(same as Condition)','','','']],E('If','',{condition:{kind:'bool',path:'door_open'},operations:[]}));
O('Repeat','Control flow','async','none','Runs the body N times in sequence. StopLoop exits early.',[['count','int/expr','1','Iterations'],['operations','op list','—','Body']],E('Repeat','',{count:3,operations:[E('PlayAnimation','Light_01',{trigger:'Blink'}),E('Delay','',{ms:150})]}));
O('StopLoop','Control flow','sync','none','Asks the innermost Repeat/For/ForEach to stop before its next iteration (the current one finishes).',[],E('StopLoop',''));
O('CallFunction','Control flow','async','none','Runs a named op list from linkage Functions. Awaited inline, unless the name starts with async_ or ends with _async (then fire-and-forget).',
 [['name','string','required','Function name'],['copyPicked','bool','false','Pass current picks into an async_ function']],E('CallFunction','',{name:'RefreshUIEnergyBar'}));

/* ---------- Picking & loops ---------- */
const fam = ['family','string','required','C3 family or type to pick from'];
O('PickAll','Picking & loops','sync','none','Resets the pick to every instance of the family/type.',[fam],E('PickAll','',{family:'Pegs'}));
O('PickByComparison','Picking & loops','sync','none','Keeps instances where left <op> right is true (C3 "compare instance variable/X").',[fam,['left','expr','—','Per-candidate expression (e.g. Pegs.hits)'],['op','string','"="','= != < <= > >='],['right','expr','—','Value']],E('PickByComparison','',{family:'Pegs',left:'Pegs.hits',op:'>=',right:2}));
O('PickByEvaluate','Picking & loops','sync','none','Keeps instances where the expression is non-zero.',[fam,['expression','expr','—','Per candidate']],E('PickByEvaluate','',{family:'Pegs',expression:'Pegs.Visible = 1'}));
O('PickByHighestLowest','Picking & loops','sync','none','Keeps the instance with the highest or lowest value.',[fam,['expression','expr','—','Value per candidate'],['mode','string','"highest"','highest / lowest'],['pickAllTied','bool','false','Keep ties']],E('PickByHighestLowest','',{family:'Pegs',expression:'Pegs.Y',mode:'lowest'}));
O('PickByOverlap','Picking & loops','sync','none','Keeps instances overlapping any instance of another family.',[fam,['otherFamily','string','required','Family to test against']],E('PickByOverlap','',{family:'Pegs',otherFamily:'ExplosionZone'}));
O('PickNthInstance','Picking & loops','sync','none','Keeps the Nth instance (negative counts from the end).',[fam,['index','int','0','Index']],E('PickNthInstance','',{family:'Buckets',index:0}));
O('PickRandomInstance','Picking & loops','sync','none','Keeps one random instance (deterministic in physics levels).',[fam],E('PickRandomInstance','',{family:'Pegs'}));
O('ForEach','Picking & loops','async','none','Runs the body once per instance with $self = that instance (optionally sorted).',[fam,['operations','op list','required','Body'],['ordered','bool','false','Sort first'],['orderExpression','expr','—','Sort key'],['orderDirection','string','"asc"','asc / desc']],
 E('ForEach','',{family:'Pegs',ordered:true,orderExpression:'Pegs.Y',orderDirection:'desc',operations:[E('PlayAnimation','$self',{trigger:'Pop'}),E('Delay','',{ms:100})]}));
O('For','Picking & loops','async','none','Counting loop. Read the index with loopindex("name").',[['name','string','required','Loop name'],['start / end','number/expr','—','Inclusive range'],['operations','op list','—','Body']],
 E('For','',{name:'i',start:0,end:4,operations:[E('ArrayPush','arr1',{value:'loopindex("i") * 10'})]}));

/* ---------- Slide ---------- */
O('BuildSlideConnections','Slide','sync','none','Connects ConnectionPointComponents into slide rails (ChainController) the ball can ride.',[['maxDistance','float K','100','Max link length'],['groupKey','string','"Slide"','Only this group ("" = all)'],['extendEnds','bool','false','Extend rail ends']],E('BuildSlideConnections','',{maxDistance:120}));
O('SetSlideConfig','Slide','sync','object','Tunes how the ball rides rails (BallChainRider).',[['minAlignment','float','—','Entry alignment'],['minEntrySpeed','float','—','Speed to enter'],['minSpeedToStay','float','—','Speed to stay on'],['arcFriction','float','—','Friction on arcs']],E('SetSlideConfig','Ball',{minEntrySpeed:2.5}));

/* ---------- Bumpers ---------- */
O('BumperSetup','Bumpers','sync','object','Sets how many bumps fill the bumper (BumperController): first the blue stage, then the purple stage on top. Empties the bumper straight away. Targets the bumper or a parent of it; a family target sets every member.',
 [['blueMaxBumps','int/expr','prefab value','Bumps to fill blue (at least 1)'],['purpleMaxBumps','int/expr','prefab value','Bumps to fill purple after blue (at least 1)']],
 E('BumperSetup','Bumpers',{blueMaxBumps:'tmp_ltcTier1Threshold',purpleMaxBumps:'max(1, tmp_ltcTier2Threshold - tmp_ltcTier1Threshold)'}),'Values can be variables or expressions. BumperSetup empties the bumper, so run it before the round, not mid-round.');
O('BumperBump','Bumpers','sync','object','Fills the bumper by one step and plays its glow. Blue fills first, then purple; a particle burst plays when each stage fills up. Once fully filled, a bump only replays the purple glow. A bump during a reset fade cancels the fade and starts again from empty.',[],
 E('BumperBump','$peer'),'Usually on the ball\'s OnCollide with the Bumpers family, targeting $peer.');
O('BumperReset','Bumpers','sync','object','Fades the bumper fill out (over the prefab\'s resetDuration), then empties it. Does nothing if BumperCollect ran since the last bump.',[],
 E('BumperReset','Bumpers'),'Typically at round end on the Bumpers family.');
O('BumperCollect','Bumpers','sync','object','Fades the bumper fill out over the prefab\'s onCollectDuration, for when its reward is collected. The next BumperReset then plays no animation.',[],
 E('BumperCollect','Bumper_Medium_Inca'),'Use it when the bumper pays out; the round-end BumperReset is skipped for that bumper.');

/* ---------- Browser ---------- */
O('GoToUrl','Browser','sync','none','Opens a URL in the device browser.',[['url','string','required','Raw URL (not evaluated)']],E('GoToUrl','',{url:'https://example.com/help'}));
O('BrowserAlert','Browser','sync','none','Logs a message (no dialog on device).',[['message','expr','—','Evaluated']],E('BrowserAlert','',{message:'"score: " & score'}));
O('CloseBrowser','Browser','sync','none','Quits the app (Application.Quit).',[],E('CloseBrowser',''));

/* ---------- Dictionary / Array ---------- */
const plug = 'Stored on the target object if it has a controller, otherwise in a level-wide store named by TargetObjectId. Not reset between rounds.';
O('DictionaryAddKey','Dictionary','sync','opt','Adds or overwrites a key. '+plug,[['key','string','—','Key (raw)'],['value','any/expr','—','Value; quote literal strings']],E('DictionaryAddKey','RewardDict',{key:'coins',value:250}));
O('DictionaryDeleteKey','Dictionary','sync','opt','Deletes a key (object-backed dictionaries only).',[['key','string','—','Key']],E('DictionaryDeleteKey','RewardDict',{key:'coins'}));
O('DictionaryClear','Dictionary','sync','opt','Clears the dictionary (object-backed only).',[],E('DictionaryClear','RewardDict'));
O('ArrayPush','Array','sync','opt','Appends a value. '+plug,[['value','any/expr','—','Value']],E('ArrayPush','arr1',{value:5}));
O('ArrayPop','Array','sync','opt','Removes the last value.',[],E('ArrayPop','arr1'));
O('ArrayClear','Array','sync','opt','Empties the array.',[],E('ArrayClear','arr1'));
O('ArrayInsert','Array','sync','opt','Inserts at an index (clamped).',[['index','int','—','Position'],['value','any/expr','—','Value']],E('ArrayInsert','arr1',{index:0,value:99}));
O('ArrayDeleteAt','Array','sync','opt','Removes at an index (out of range = nothing).',[['index','int','—','Position']],E('ArrayDeleteAt','arr1',{index:2}));
O('ArraySetAt','Array','sync','opt','Sets a value at an index (pads with null).',[['index','int','—','Position'],['value','any/expr','—','Value']],E('ArraySetAt','arr1',{index:1,value:'"gold"'}));

/* ---------- JSON ---------- */
O('JsonParse','JSON','sync','opt','Parses JSON text into a named JSON instance. TargetObjectId is the INSTANCE NAME; afterwards Name.Get("a.b") works in expressions.',[['json','string/expr','—','Text, e.g. AJAX.LastData']],E('JsonParse','RewardJSON',{json:'AJAX.LastData'}));
O('JsonSetPath','JSON','sync','opt','Writes a value at a dotted path (creates missing objects; no array indices).',[['path','string','—','e.g. "player.coins"'],['value','any','""','Value']],E('JsonSetPath','SaveJSON',{path:'steal.done',value:1}));
O('JsonDeletePath','JSON','sync','opt','Deletes a path (object-backed JSON only). On an array element it deletes the whole array.',[['path','string','—','JSONPath']],E('JsonDeletePath','SaveJSON',{path:'steal.tmp'}));
O('JsonClear','JSON','sync','opt','Clears object-backed JSON.',[],E('JsonClear','SaveJSON'));
O('JsonForEach','JSON','sync','opt','Loops over entries of the last parsed JSON; actions run per entry (JSON.Get reads the current entry).',[['path','string','—','JSONPath to iterate'],['actions','JSON STRING','—','Op array encoded as a string']],
 E('JsonForEach','',{path:'$.rewards[*]',actions:'[{"op":"ArrayPush","TargetObjectId":"arr1","params":{"value":"JSON.Get(\\"amount\\")"}}]'}),'actions must be a JSON-encoded string, not a nested array.');

/* ---------- AJAX ---------- */
O('AjaxRequest','AJAX','sync','none','Sends an HTTP request and returns immediately. The result arrives in AjaxListeners with the same tag (AJAX.LastData, AJAX.StatusCode…). With fast launch, wallet/progress POSTs are queued locally and "succeed" next frame with LastData = the request body.',
 [['tag','string','—','Routing key for AjaxListeners'],['url','expr','required','User.Id / Level.Id are substituted'],['method','expr','GET','Must be a quoted literal: "\\"POST\\""'],['body','expr','—','JSON body; C3 " & expr & " interpolation']],
 E('AjaxRequest','',{tag:'steal_crash_save',url:'https://kononagames.info/api/player/level?user_id=User.Id&level_id=Level.Id',method:'"POST"',body:'{"firstStealEver":1}'}));
O('AjaxSetHeader','AJAX','sync','none','Adds a header to the NEXT request only.',[['name','expr','required','Header name'],['value','expr','—','Value']],E('AjaxSetHeader','',{name:'"Content-Type"',value:'"application/json"'}));
O('AjaxSetTimeout','AJAX','sync','none','Timeout for the NEXT request only (whole seconds, min 1).',[['ms / seconds','int / float','—','Timeout']],E('AjaxSetTimeout','',{seconds:10}));

/* ---------- Forms ---------- */
const sl = (n,d,par,def,ex) => O(n,'Slider','sync','object',d,[[par,par==='enabled'?'bool':'float',def,'Value']],E(n,'Bet_Slider',{[par]:ex}));
sl('SetSliderValue','Sets the slider value.','value','0',3);
sl('SetSliderMinimum','Sets the slider minimum.','value','0',1);
sl('SetSliderMaximum','Sets the slider maximum.','value','100',10);
sl('SetSliderStep','Sets the slider step.','value','1',1);
sl('SetSliderEnabled','Enables/disables the slider.','enabled','true',false);
O('AddListItem','List','sync','object','Appends a list item.',[['text','string','—','Item text (raw)']],E('AddListItem','Level_List',{text:'Inca'}));
O('AddListItemAt','List','sync','object','Inserts a list item.',[['index','int','0','Position'],['text','string','—','Text']],E('AddListItemAt','Level_List',{index:0,text:'Farm'}));
O('ClearList','List','sync','object','Removes all items.',[],E('ClearList','Level_List'));
O('RemoveListItem','List','sync','object','Removes an item.',[['index','int','—','Position']],E('RemoveListItem','Level_List',{index:1}));
O('SetListItemText','List','sync','object','Changes an item\'s text.',[['index','int','—','Position'],['text','string','—','Text']],E('SetListItemText','Level_List',{index:0,text:'Cruise'}));
O('SetListSelection','List','sync','object','Selects an item.',[['index','int','—','Position']],E('SetListSelection','Level_List',{index:2}));
O('SetListEnabled','List','sync','object','Enables/disables the list.',[['enabled','bool','true','On/off']],E('SetListEnabled','Level_List',{enabled:true}));
O('SetPlaceholder','Text input','sync','object','Sets the input placeholder.',[['text','string','—','Placeholder']],E('SetPlaceholder','Name_Input',{text:'Your name'}));
O('AppendText','Text input','sync','object','Appends text to the input.',[['text','string','—','Text']],E('AppendText','Log_Input',{text:'\nround done'}));
O('SetMaxLength','Text input','sync','object','Limits input length.',[['maxLength','int','-1','-1 = unlimited']],E('SetMaxLength','Name_Input',{maxLength:12}));
O('SetReadOnly','Text input','sync','object','Makes the input read-only.',[['readOnly','bool','false','On/off']],E('SetReadOnly','Log_Input',{readOnly:true}));
O('SetInputEnabled','Text input','sync','object','Enables/disables the input.',[['enabled','bool','true','On/off']],E('SetInputEnabled','Name_Input',{enabled:false}));
O('SetInputFocused','Text input','sync','object','Focuses the input.',[['focused','bool','true','Focus/blur']],E('SetInputFocused','Name_Input',{focused:true}));
O('ScrollToBottom','Text input','sync','object','Scrolls the input to the end.',[],E('ScrollToBottom','Log_Input'));
O('SetTooltip','Text input','sync','object','No-op (logs only), kept for C3 compatibility.',[['text','string','—','Ignored']],E('SetTooltip','Name_Input',{text:'hint'}));

/* ---------- Web elements ---------- */
const sel = [['selector','CSS','""','Element inside ("" = root)'],['matchAll','bool','false','Apply to all matches']];
const W = (n,d,p,par) => O(n,'Web elements','sync','object',d+' Needs a WebElementController (C3 HTML Element / Iframe).',p.concat(sel),E(n,'Promo_Html',par));
W('SetHtmlContent','Sets inner HTML or text.',[['content','string','—','HTML/text'],['contentType','string','html','"text" = textContent']],{content:'<b>Double coins!</b>'});
W('InsertHtmlContent','Inserts HTML at a position.',[['content','string','—','HTML'],['position','string','end','start/before/after/end']],{content:'<p>New</p>',position:'end'});
W('RemoveHtmlContent','Removes matched elements.',[],{selector:'.old'});
W('SetHtmlStyle','Sets a CSS property.',[['property','string','—','CSS property'],['value','string','—','Value']],{property:'color',value:'#ff0'});
W('SetHtmlAttribute','Sets an attribute.',[['attribute','string','—','Name'],['value','string','—','Value']],{attribute:'title',value:'Promo'});
W('RemoveHtmlAttribute','Removes an attribute.',[['attribute','string','—','Name']],{attribute:'title'});
W('AddHtmlClass','Adds a CSS class.',[['class','string','—','Class']],{class:'glow'});
W('RemoveHtmlClass','Removes a CSS class.',[['class','string','—','Class']],{class:'glow'});
W('ToggleHtmlClass','Toggles a CSS class.',[['class','string','—','Class']],{class:'open'});
W('SetHtmlScroll','Scrolls the element.',[['direction','string','top','top / left'],['position','float px','—','Offset']],{direction:'top',position:0});
W('SetIframeUrl','Points an iframe at a URL.',[['url','string','—','URL']],{url:'https://example.com/promo'});
W('PostWebMessage','window.postMessage into the element.',[['message','string','—','Message']],{message:'start'});
W('ReloadWebElement','Reloads the element.',[],{});
}
