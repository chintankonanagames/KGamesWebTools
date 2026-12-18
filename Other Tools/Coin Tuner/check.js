
{
/* ---------- data ---------- */
const PREFAB=[{"name":"CoinsFromBucket","key":"coin","cfg":{"rewardKey":"coin3d","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":1,"moveCloudWithCloudRadius":1,"bursts":[{"startTime":0.04,"count":16,"cycles":1,"interval":0}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":0,"scaleBySortingMin":0.9,"scaleBySortingMax":1.1,"scaleInner":1.1,"scaleOuter":0.9,"cloudShape":"Circle","cloudRadius":1.2,"cloudRadiusByCount":[[25,1.2000148,0.025026936,0.025026936],[45,1.7005535,0.025026936,0.010659334],[120,2.5000036,0.010659334,0.010659334]],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0.173,"flyToCloudMin":0.2,"flyToCloudMax":0.4,"flyToCloudEase":"OutQuad","bobAmplitude":0.1,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":true,"gravityCarry":0.15,"gravityOverTime":[[0,-0.000452952,8.969379e-07,8.969379e-07],[1,2.5000005,0.017789891,0.017789891]],"gravityDrag":0.9,"gravityMaxOffset":0.8,"cashoutOnCloudArrival":false,"cashoutDelay":0.75,"cashoutStagger":0.015,"cashoutStaggerDecay":0.927,"cashoutClosestFirst":false,"cashoutCenterFirst":true,"cashoutOrderJitter":0.129,"cashoutMaxTime":1.8,"cashoutFlyMin":0.2,"cashoutFlyMax":0.4,"cashoutEase":"InBack","cashoutEndScale":0.9,"singleRewardUntilCashout":false,"vanishTowardTarget":true,"vanishTravelDistance":0,"vanishEndScale":1,"vanishBrightnessCurve":[[0.15,1,19.716045,19.716045],[0.47835433,1.3673748,-2.4060068,-2.4060068],[0.7283374,1.0175881,-0.07405788,-0.07405788],[1,1.0000114,-0.41216448,-0.41216448]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,-4.200974,-4.200974]],"vanishTimeJitter":0.392,"vanishEase":"InQuad","destinationParticleStopDelay":0.15,"deathParticleChance":0.4,"deathParticleCount":1,"deathParticleTimeOffset":-0.15,"deathParticleInheritVelocity":1,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":true,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,2.0]}},{"name":"ChargeFromPegs","key":"charge","cfg":{"rewardKey":"charge","autoFindRewardDestination":1,"rewardDestinationTargetName":"Ball","targetIsMovingObject":true,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0,"count":3,"cycles":1,"interval":0.08}],"spawnScaleFrom":1,"spawnScaleDuration":0,"spawnScaleEase":"OutQuart","spawnHoldTime":0,"baseSortingOrder":0,"scaleBySortingMin":1,"scaleBySortingMax":1,"scaleInner":1,"scaleOuter":1,"cloudShape":"Ring","cloudRadius":0.45,"cloudRadiusByCount":[],"startFillFraction":1,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.07,"flyToCloudMax":0.2,"flyToCloudEase":"OutQuad","bobAmplitude":0,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0,"driftDurationMin":0.2,"driftDurationMax":0.4,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.025,"cashoutStagger":0.005,"cashoutStaggerDecay":0.9,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":0,"cashoutFlyMin":0.3,"cashoutFlyMax":1.25,"cashoutEase":"InSine","cashoutEndScale":1,"singleRewardUntilCashout":false,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.25,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":12,"movingTargetMaxLifetime":1.5,"movingTargetFullFlightDistance":5,"movingTargetNoiseAmplitude":0.4,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":true,"movingTargetMaxStretch":1.5,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":true,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":false,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,0.0]}},{"name":"DrummerCoins","key":"drummer_coin","cfg":{"rewardKey":"drummer_coin","autoFindRewardDestination":0,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0.9,"count":4,"cycles":1,"interval":0},{"startTime":0.9,"count":6,"cycles":1,"interval":0},{"startTime":1.2,"count":10,"cycles":1,"interval":0},{"startTime":1.2,"count":14,"cycles":1,"interval":0},{"startTime":2.2,"count":4,"cycles":1,"interval":0},{"startTime":2.5,"count":10,"cycles":1,"interval":0},{"startTime":3.4,"count":14,"cycles":3,"interval":0.3},{"startTime":3.55,"count":6,"cycles":3,"interval":0.3},{"startTime":4.2,"count":12,"cycles":1,"interval":0},{"startTime":4.2,"count":8,"cycles":1,"interval":0.2},{"startTime":4.4,"count":14,"cycles":1,"interval":0},{"startTime":4.4,"count":18,"cycles":1,"interval":0}],"spawnScaleFrom":0.3,"spawnScaleDuration":0.2,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":500,"scaleBySortingMin":0.9,"scaleBySortingMax":1.1,"scaleInner":1.1,"scaleOuter":0.9,"cloudShape":"Circle","cloudRadius":4.2,"cloudRadiusByCount":[],"startFillFraction":0.4,"evenCloudSpread":true,"cloudCenterBias":1,"flyToCloudMin":0.4,"flyToCloudMax":1.2,"flyToCloudEase":"OutSine","bobAmplitude":0.25,"bobDurationMin":0.6,"bobDurationMax":1,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":2,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":4.3,"cashoutStagger":0.015,"cashoutStaggerDecay":0.985,"cashoutClosestFirst":false,"cashoutCenterFirst":true,"cashoutOrderJitter":0.709,"cashoutMaxTime":0.9,"cashoutFlyMin":0.15,"cashoutFlyMax":0.2,"cashoutEase":"InQuint","cashoutEndScale":0.9,"singleRewardUntilCashout":false,"vanishTowardTarget":true,"vanishTravelDistance":0,"vanishEndScale":1,"vanishBrightnessCurve":[[0.15,1,19.716045,19.716045],[0.47835433,1.3673748,-2.4060068,-2.4060068],[0.7283374,1.0175881,-0.07405788,-0.07405788],[1,1.0000114,-0.41216448,-0.41216448]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,-4.200974,-4.200974]],"vanishTimeJitter":0.606,"vanishEase":"InQuad","destinationParticleStopDelay":0.15,"deathParticleChance":0.4,"deathParticleCount":1,"deathParticleTimeOffset":-0.15,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastReward","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":true,"anchors":{"spawnPoint":[0.0,0.8],"cloudCenter":[0.0,10.529]}},{"name":"LTCFromBumper","key":"bumper_coin","cfg":{"rewardKey":"bumper_coin_2","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0,"count":3,"cycles":5,"interval":0}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0.3,"baseSortingOrder":0,"scaleBySortingMin":1,"scaleBySortingMax":1,"scaleInner":1,"scaleOuter":1,"cloudShape":"Circle","cloudRadius":1.5,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.2,"flyToCloudMax":0.4,"flyToCloudEase":"OutSine","bobAmplitude":0.2,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.75,"cashoutStagger":0.3,"cashoutStaggerDecay":0.9,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":1,"cashoutFlyMin":2,"cashoutFlyMax":2,"cashoutEase":"InBack","cashoutEndScale":0.4,"singleRewardUntilCashout":true,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,1.73]}},{"name":"LTCFromBumperBlue","key":"bumper_coin_blue","cfg":{"rewardKey":"bumper_coin_blue","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0,"count":3,"cycles":5,"interval":0}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":0,"scaleBySortingMin":1,"scaleBySortingMax":1,"scaleInner":1,"scaleOuter":1,"cloudShape":"Circle","cloudRadius":1.5,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.2,"flyToCloudMax":0.4,"flyToCloudEase":"InOutSine","bobAmplitude":0,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.5,0,0],[2,2,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.75,"cashoutStagger":0.3,"cashoutStaggerDecay":0.9,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":1,"cashoutFlyMin":2,"cashoutFlyMax":2,"cashoutEase":"InBack","cashoutEndScale":0.4,"singleRewardUntilCashout":true,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":1,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":1,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,1.73]}},{"name":"LTCFromBumperPurple","key":"bumper_coin_purple","cfg":{"rewardKey":"bumper_coin_purple","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0,"count":3,"cycles":5,"interval":0}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":0,"scaleBySortingMin":1,"scaleBySortingMax":1,"scaleInner":1,"scaleOuter":1,"cloudShape":"Circle","cloudRadius":1.5,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.2,"flyToCloudMax":0.4,"flyToCloudEase":"InOutSine","bobAmplitude":0,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.5,0,0],[2,2,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.75,"cashoutStagger":0.3,"cashoutStaggerDecay":0.9,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":1,"cashoutFlyMin":2,"cashoutFlyMax":2,"cashoutEase":"InBack","cashoutEndScale":0.4,"singleRewardUntilCashout":true,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":1,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":1,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,1.73]}},{"name":"ShieldsFromPeg","key":"shield","cfg":{"rewardKey":"shield","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0,"count":3,"cycles":5,"interval":0}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":0,"scaleBySortingMin":1,"scaleBySortingMax":1,"scaleInner":1,"scaleOuter":1,"cloudShape":"Circle","cloudRadius":1.5,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.2,"flyToCloudMax":0.4,"flyToCloudEase":"OutSine","bobAmplitude":0.1,"bobDurationMin":0.2,"bobDurationMax":0.4,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":1,"cashoutStagger":0.03,"cashoutStaggerDecay":0.9,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":0,"cashoutFlyMin":0.5,"cashoutFlyMax":0.5,"cashoutEase":"InBack","cashoutEndScale":1,"singleRewardUntilCashout":false,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,2.27]}},{"name":"MoleCoins","key":"mole_coin","cfg":{"rewardKey":"drummer_coin","autoFindRewardDestination":0,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0.62,"count":3,"cycles":3,"interval":0.05},{"startTime":0.7,"count":10,"cycles":3,"interval":0.08},{"startTime":0.8,"count":16,"cycles":3,"interval":0.1},{"startTime":0.9,"count":24,"cycles":3,"interval":0.1}],"spawnScaleFrom":0.6,"spawnScaleDuration":0.15,"spawnScaleEase":"InQuad","spawnHoldTime":0,"baseSortingOrder":500,"scaleBySortingMin":0.9,"scaleBySortingMax":1.1,"scaleInner":1.1,"scaleOuter":0.9,"cloudShape":"Circle","cloudRadius":2.8,"cloudRadiusByCount":[],"startFillFraction":0.4,"evenCloudSpread":false,"cloudCenterBias":1,"flyToCloudMin":0.4,"flyToCloudMax":0.5,"flyToCloudEase":"OutQuint","bobAmplitude":0.25,"bobDurationMin":0.6,"bobDurationMax":1,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":2,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":1,"cashoutStagger":0.02,"cashoutStaggerDecay":0.985,"cashoutClosestFirst":false,"cashoutCenterFirst":true,"cashoutOrderJitter":0.709,"cashoutMaxTime":5,"cashoutFlyMin":0.15,"cashoutFlyMax":0.2,"cashoutEase":"InQuint","cashoutEndScale":0.9,"singleRewardUntilCashout":false,"vanishTowardTarget":true,"vanishTravelDistance":0,"vanishEndScale":1,"vanishBrightnessCurve":[[0.15,1,19.716045,19.716045],[0.47835433,1.3673748,-2.4060068,-2.4060068],[0.7283374,1.0175881,-0.07405788,-0.07405788],[1,1.0000114,-0.41216448,-0.41216448]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,-4.200974,-4.200974]],"vanishTimeJitter":0.606,"vanishEase":"InQuad","destinationParticleStopDelay":0.15,"deathParticleChance":0.4,"deathParticleCount":1,"deathParticleTimeOffset":-0.15,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastReward","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":true,"anchors":{"spawnPoint":[0.0,0.8],"cloudCenter":[0.0,10.529]}},{"name":"CoinsWelcomeReward","key":"welcome_coinx","cfg":{"rewardKey":"fullscreen_coin","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0.2,"count":250,"cycles":1,"interval":0.05}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":100,"scaleBySortingMin":0.9,"scaleBySortingMax":1.1,"scaleInner":0.9,"scaleOuter":1.1,"cloudShape":"Circle","cloudRadius":6,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.1,"flyToCloudMax":0.3,"flyToCloudEase":"OutSine","bobAmplitude":0.2,"bobDurationMin":0.3,"bobDurationMax":0.6,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.15,"cashoutStagger":0.03,"cashoutStaggerDecay":0.925,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":2,"cashoutFlyMin":0.2,"cashoutFlyMax":0.4,"cashoutEase":"InBack","cashoutEndScale":1,"singleRewardUntilCashout":false,"vanishTowardTarget":true,"vanishTravelDistance":0,"vanishEndScale":1,"vanishBrightnessCurve":[[0.15,1,19.716045,19.716045],[0.47835433,1.3673748,-2.4060068,-2.4060068],[0.7283374,1.0175881,-0.07405788,-0.07405788],[1,1.0000114,-0.41216448,-0.41216448]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":false,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,2.5]}},{"name":"BallsWelcomeReward","key":"welcome_ballx","cfg":{"rewardKey":"fullscreen_coin","autoFindRewardDestination":1,"rewardDestinationTargetName":"UI_SC_Target","targetIsMovingObject":false,"moveScoreRootWithCloudRadius":0,"moveCloudWithCloudRadius":0,"bursts":[{"startTime":0.2,"count":50,"cycles":1,"interval":0.05}],"spawnScaleFrom":0.2,"spawnScaleDuration":0.15,"spawnScaleEase":"OutBack","spawnHoldTime":0,"baseSortingOrder":100,"scaleBySortingMin":0.9,"scaleBySortingMax":1.1,"scaleInner":0.9,"scaleOuter":1.1,"cloudShape":"Circle","cloudRadius":6,"cloudRadiusByCount":[],"startFillFraction":0.5,"evenCloudSpread":false,"cloudCenterBias":0,"flyToCloudMin":0.1,"flyToCloudMax":0.3,"flyToCloudEase":"OutSine","bobAmplitude":0.2,"bobDurationMin":0.3,"bobDurationMax":0.6,"bobEase":"InOutSine","driftAmplitude":0.1,"driftDurationMin":1.2,"driftDurationMax":3,"simulateGravity":false,"gravityCarry":0.15,"gravityOverTime":[[0,0.2,0,0],[3,1,0,0]],"gravityDrag":2,"gravityMaxOffset":0.35,"cashoutOnCloudArrival":false,"cashoutDelay":0.15,"cashoutStagger":0.03,"cashoutStaggerDecay":0.925,"cashoutClosestFirst":false,"cashoutCenterFirst":false,"cashoutOrderJitter":0.3,"cashoutMaxTime":2,"cashoutFlyMin":0.2,"cashoutFlyMax":0.4,"cashoutEase":"InBack","cashoutEndScale":1,"singleRewardUntilCashout":false,"vanishTowardTarget":false,"vanishTravelDistance":1,"vanishEndScale":1.5,"vanishBrightnessCurve":[[0,1,4,4],[1,3,0,0]],"vanishAlphaCurve":[[0,1,0,0],[0.7,1,0,0],[1,0,0,0]],"vanishTimeJitter":0.25,"vanishEase":"OutQuad","destinationParticleStopDelay":0.15,"deathParticleChance":1,"deathParticleCount":1,"deathParticleTimeOffset":0,"deathParticleInheritVelocity":0,"movingTargetMaxSpeed":0,"movingTargetMaxLifetime":0,"movingTargetFullFlightDistance":0,"movingTargetNoiseAmplitude":0,"movingTargetNoiseFrequency":1.5,"orientRewardToMovement":false,"movingTargetMaxStretch":1,"movingTargetStretchAtSpeed":10,"orientCloudToTarget":false,"useSpawnAnimatorTrigger":0,"spawnTriggerParameter":"Do","spawnTriggerFirstRewardOnly":0,"onLastRewardTrigger":"OnLastCoin","onLastRewardDelay":0.5},"hasDest":true,"hasDeath":false,"anchors":{"spawnPoint":[0.0,0.0],"cloudCenter":[0.0,1.5]}}];
const EASES=['Linear','InSine','OutSine','InOutSine','InQuad','OutQuad','InOutQuad','InCubic','OutCubic','InOutCubic','InQuart','OutQuart','InOutQuart','InQuint','OutQuint','InOutQuint','InExpo','OutExpo','InOutExpo','InCirc','OutCirc','InOutCirc','InElastic','OutElastic','InOutElastic','InBack','OutBack','InOutBack','InBounce','OutBounce','InOutBounce'];
/* code defaults from RewardFlyConfig, in field order */
const DEF={rewardKey:'coin',autoFindRewardDestination:true,rewardDestinationTargetName:'UI_SC_Target',targetIsMovingObject:false,moveScoreRootWithCloudRadius:false,moveCloudWithCloudRadius:false,bursts:[],spawnScaleFrom:.4,spawnScaleDuration:.15,spawnScaleEase:'OutBack',spawnHoldTime:0,baseSortingOrder:0,scaleBySortingMin:1,scaleBySortingMax:1,scaleInner:1,scaleOuter:1,cloudShape:'Circle',cloudRadius:1,cloudRadiusByCount:[],startFillFraction:.3,evenCloudSpread:false,cloudCenterBias:0,flyToCloudMin:.4,flyToCloudMax:.7,flyToCloudEase:'OutSine',bobAmplitude:.15,bobDurationMin:.6,bobDurationMax:1,bobEase:'InOutSine',driftAmplitude:.1,driftDurationMin:1.2,driftDurationMax:2,simulateGravity:false,gravityCarry:.15,gravityOverTime:[[0,.5,0,0],[2,2,0,0]],gravityDrag:2,gravityMaxOffset:.35,cashoutOnCloudArrival:false,cashoutDelay:2.5,cashoutStagger:.06,cashoutStaggerDecay:.9,cashoutClosestFirst:false,cashoutCenterFirst:false,cashoutOrderJitter:.3,cashoutMaxTime:0,cashoutFlyMin:.3,cashoutFlyMax:.5,cashoutEase:'InBack',cashoutEndScale:1,singleRewardUntilCashout:false,vanishTowardTarget:false,vanishTravelDistance:2.5,vanishEndScale:.9,vanishBrightnessCurve:[[.15,1,1.177038,1.177038],[.510829,2.736757,-.950852,-.950852],[.662273,1.176776,-.883401,-.883401],[1,1.000011,-.349992,-.349992]],vanishAlphaCurve:[[0,1,0,0],[.7,1,0,0],[1,0,-4.200974,-4.200974]],vanishTimeJitter:.606,vanishEase:'OutQuad',destinationParticleStopDelay:.25,deathParticleChance:1,deathParticleCount:1,deathParticleTimeOffset:0,deathParticleInheritVelocity:0,movingTargetMaxSpeed:0,movingTargetMaxLifetime:0,movingTargetFullFlightDistance:0,movingTargetNoiseAmplitude:0,movingTargetNoiseFrequency:1.5,orientRewardToMovement:false,movingTargetMaxStretch:1,movingTargetStretchAtSpeed:10,orientCloudToTarget:false,useSpawnAnimatorTrigger:false,spawnTriggerParameter:'Do',spawnTriggerFirstRewardOnly:false,onLastRewardTrigger:'OnLastReward',onLastRewardDelay:.5};
const DDEF={auto:true,speed:1,moveTarget:false,hasDest:true,hasDeath:false,spots:false,trails:false,desc:true};
const clone=o=>JSON.parse(JSON.stringify(o));

/* field: [key, label, type, min, max, step, description]  n number, b bool, e ease, s shape, c curve, t text */
const SEC=[
{h:'Spawn bursts',n:'How many rewards appear and when. Each burst spawns its count every interval, cycles times, starting startTime seconds after Play. The total (count × cycles, summed) drives the cloud fill, the sort sizing and the label. A burst with cycles 0 or less is skipped.',bursts:1,f:[]},
{h:'Spawn pop-in',f:[
['spawnScaleFrom','Start size','n',0,1.5,.01,'Size a reward has the moment it appears, as a fraction of its full size. 1 = no pop.'],
['spawnScaleDuration','Pop duration','n',0,1,.01,'Seconds to grow from the start size to full size.'],
['spawnScaleEase','Pop ease','e',0,0,0,'Shape of the grow. OutBack overshoots past full size and settles, which reads as a pop.'],
['spawnHoldTime','Hold at spawn','n',0,2,.01,'Seconds a reward sits where it spawned (still bobbing) before flying to the cloud.']]},
{h:'Sizing',f:[
['scaleBySortingMin','Size of first spawned','n',.2,2,.01,'Size multiplier for the run\'s first reward, drawn at the bottom.'],
['scaleBySortingMax','Size of last spawned','n',.2,2,.01,'Size multiplier for the last reward, drawn on top; the ones in between blend by spawn order.'],
['scaleInner','Size at cloud centre','n',.2,2,.01,'Size multiplier for a reward landing at the cloud\'s centre.'],
['scaleOuter','Size at cloud edge','n',.2,2,.01,'Size multiplier for a reward landing on the edge; blended by distance in between.']]},
{h:'Fly to cloud',f:[
['cloudShape','Cloud shape','s',0,0,0,'Circle fills a disk around cloudCenter. Ring puts every reward on the edge.'],
['cloudRadius','Cloud radius','n',0,8,.05,'Radius of the cloud in world units (the dashed circle).'],
['cloudRadiusByCount','Radius by count','c',0,0,0,'Optional: X = total reward count, Y = multiplier on the radius, so a big payout spreads wider. No keys = off.'],
['startFillFraction','Start fill','n',0,1,.01,'Circle only. The disk starts at this fraction of the radius and grows as rewards arrive, so early ones land near the middle.'],
['evenCloudSpread','Even spread','b',0,0,0,'Each landing spot is the best of 10 random tries (farthest from taken spots): no clumps or gaps.'],
['cloudCenterBias','Centre bias','n',0,1,.01,'Circle only. 0 = even density; 1 packs rewards toward the centre.'],
['flyToCloudMin','Fly-in time min','n',0,2,.01,'Shortest flight from spawn to the cloud spot, in seconds.'],
['flyToCloudMax','Fly-in time max','n',0,2,.01,'Longest flight; each reward picks a random time between min and max.'],
['flyToCloudEase','Fly-in ease','e',0,0,0,'Shape of the fly-in. OutSine starts fast and slows into the spot.']]},
{h:'Float and drift',n:'Both start at spawn, at a random point in their cycle, and run through the fly-in and the wait in the cloud.',f:[
['bobAmplitude','Bob height','n',0,1,.01,'Total up-and-down travel in world units. 0 = off.'],
['bobDurationMin','Bob time min','n',.01,3,.01,'Shortest half-cycle (one move up or down), in seconds.'],
['bobDurationMax','Bob time max','n',.01,3,.01,'Longest half-cycle; each reward picks its own so they don\'t bob in step.'],
['bobEase','Bob ease','e',0,0,0,'Shape of each up or down move.'],
['driftAmplitude','Drift width','n',0,1,.01,'Total side-to-side travel in world units. 0 = off. Always InOutSine.'],
['driftDurationMin','Drift time min','n',.01,5,.01,'Shortest side-to-side half-cycle, in seconds.'],
['driftDurationMax','Drift time max','n',.01,5,.01,'Longest side-to-side half-cycle.']]},
{h:'Subtle gravity',shut:1,n:'A light ballistic offset on top of all tweens, from spawn to cashout. Rewards that fly to the target ease it back to zero so they still land; vanishing ones keep falling as they fade.',f:[
['simulateGravity','Simulate gravity','b',0,0,0,'Turns the section on.'],
['gravityCarry','Carried momentum','n',0,1,.01,'Fraction of the fly-in speed a reward keeps, drifting on past its spot. 0.1 to 0.25 is subtle.'],
['gravityOverTime','Gravity over time','c',0,0,0,'Downward pull (units/s²) by seconds since spawn. Sag ≈ 0.5 × value × seconds².'],
['gravityDrag','Momentum drag','n',0,10,.1,'How fast the carried momentum dies, per second. Never weakens the fall.'],
['gravityMaxOffset','Max sag','n',0,2,.01,'Farthest a reward can sag or drift, in world units. 0 = no limit.']]},
{h:'Cashout',n:'Sends every reward from the cloud to the target, once, cashoutDelay seconds after the earliest burst starts. Rewards spawned after that go straight to the target.',f:[
['cashoutOnCloudArrival','Cash out on arrival','b',0,0,0,'Each reward leaves the moment it reaches its spot. No shared cashout, so delay, stagger, order and single-reward do nothing.'],
['cashoutDelay','Cashout delay','n',0,5,.01,'Seconds after the first burst starts before the cashout begins: how long the cloud gathers and floats.'],
['cashoutStagger','First gap','n',0,1,.005,'Seconds between the first and second launch.'],
['cashoutStaggerDecay','Gap decay','n',0,1,.005,'Each next gap = previous × this. Below 1 the launches speed up; 1 keeps an even beat.'],
['cashoutClosestFirst','Closest to target first','b',0,0,0,'Rewards nearest the target leave first.'],
['cashoutCenterFirst','Centre first','b',0,0,0,'Rewards nearest the cloud centre leave first. Wins over closest-first.'],
['cashoutOrderJitter','Order jitter','n',0,1,.01,'Randomness in those orders, as a fraction of the cloud\'s diameter.'],
['cashoutMaxTime','Max cashout time','n',0,5,.01,'Caps first-to-last launch time; every gap shrinks by the same factor to fit. 0 = no cap.'],
['cashoutFlyMin','Flight time min','n',.01,3,.01,'Shortest flight from cloud to target, in seconds.'],
['cashoutFlyMax','Flight time max','n',.01,3,.01,'Longest flight; random per reward between min and max.'],
['cashoutEase','Flight ease','e',0,0,0,'Shape of the flight. InBack pulls back before shooting off (overshoot 0.4; homing flights use 1.7).'],
['cashoutEndScale','Size on arrival','n',0,3,.01,'Size on reaching the target, as a multiple of its size; linear over the flight.'],
['singleRewardUntilCashout','Single reward until cashout','b',0,0,0,'Only the first reward shows until the cashout; the rest appear on it as they launch, and it leaves last.']]},
{h:'Vanish toward target',shut:1,n:'Instead of reaching the target, each reward lifts off toward it and disappears on the way. Each vanish end counts as an arrival.',f:[
['vanishTowardTarget','Vanish toward target','b',0,0,0,'Turns the vanish on. Aimed once at launch; never homes.'],
['vanishTravelDistance','Travel distance','n',0,6,.05,'World units moved toward the target while vanishing (never past it).'],
['vanishEndScale','End size','n',0,3,.01,'Size when it disappears, as a multiple of its size.'],
['vanishBrightnessCurve','Brightness','c',0,0,0,'Brightness multiplier over the vanish (X 0 to 1). Above 1 overbrightens into bloom, shown as a glow.'],
['vanishAlphaCurve','Opacity','c',0,0,0,'Opacity multiplier over the vanish (X 0 to 1).'],
['vanishTimeJitter','Time jitter','n',0,1,.01,'Each vanish is up to this fraction shorter, and its scale and brighten end early by a random amount.'],
['vanishEase','Vanish ease','e',0,0,0,'Shape of the lift-off move.']]},
{h:'Arrival particles',shut:1,n:'Turn on Destination particles and Death particles under the preview to see these.',f:[
['destinationParticleStopDelay','Destination stop delay','n',0,2,.01,'The destination effect plays from the first arrival to the last, plus this grace time.'],
['deathParticleChance','Death chance','n',0,1,.01,'Chance (0 to 1) that a reward emits death particles when it dies.'],
['deathParticleCount','Death count','n',1,20,1,'Particles emitted per death.'],
['deathParticleTimeOffset','Death time offset','n',-1,1,.01,'Seconds from death to emit. Negative = before death, from where it is then.'],
['deathParticleInheritVelocity','Inherit velocity','n',0,2,.01,'Share of the reward\'s own speed the particles carry.']]},
{h:'Moving target homing',shut:1,n:'With Target is moving on, the cashout re-aims at the target\'s live position every 0.02 s and still lands on schedule. Off, it is a tween to where the target was at launch. The rest need it on, except the two Orient settings.',f:[
['targetIsMovingObject','Target is moving','b',0,0,0,'Switches the cashout flight to live homing.'],
['movingTargetMaxSpeed','Max speed','n',0,30,.1,'Caps speed in units per second; a capped reward falls behind and keeps chasing. 0 = no cap.'],
['movingTargetMaxLifetime','Max lifetime','n',0,5,.05,'Seconds a reward may chase before it is retired. 0 = never.'],
['movingTargetFullFlightDistance','Full-flight distance','n',0,10,.1,'Gap that gets the full flight time; closer rewards fly proportionally shorter. 0 = off.'],
['movingTargetNoiseAmplitude','Wobble width','n',0,2,.01,'Widest sideways swing in world units, fading at both ends. 0 = straight.'],
['movingTargetNoiseFrequency','Wobble frequency','n',0,6,.05,'Sideways swings per second.'],
['orientRewardToMovement','Orient to movement','b',0,0,0,'Turns each reward to face its direction of travel (also aims the fly-in and vanish).'],
['movingTargetMaxStretch','Max stretch','n',1,3,.01,'Stretches the reward with speed into a streak. 1 = off. Homing flights only.'],
['movingTargetStretchAtSpeed','Stretch at speed','n',.1,30,.1,'Speed (units per second) at which the full stretch is reached.'],
['orientCloudToTarget','Orient cloud','b',0,0,0,'Rotates cloudCenter so its top points at the target (watch the arrow and label).']]},
{h:'On last reward',shut:1,f:[
['onLastRewardDelay','Trigger delay','n',0,3,.01,'Seconds after the last arrival before onLastRewardTrigger is sent. The preview flashes the counter then.'],
['onLastRewardTrigger','Trigger name','t',0,0,0,'Animator trigger sent to rewardAnimatorController.']]},
{h:'Other fields',shut:1,n:'Exported and imported with the rest, but the preview doesn\'t animate them.',f:[
['rewardKey','Reward key','t',0,0,0,'Which reward prefab the manager spawns. The preview picks its sprite from it.'],
['autoFindRewardDestination','Auto-find destination','b',0,0,0,'Find the cashout target by name instead of using scoreCounter.'],
['rewardDestinationTargetName','Destination name','t',0,0,0,'Object name used by auto-find.'],
['moveCloudWithCloudRadius','Move cloud with radius','b',0,0,0,'PlayRewardFly only: raise the cloud by how much this run\'s radius exceeds cloudRadius.'],
['moveScoreRootWithCloudRadius','Move score root with radius','b',0,0,0,'PlayRewardFly only: shift scoreRoot the same way.'],
['baseSortingOrder','Base sorting order','n',-50,50,1,'Sorting order of the first reward; each later one draws one above.'],
['useSpawnAnimatorTrigger','Spawn animator trigger','b',0,0,0,'Set a trigger on each spawned reward\'s animator.'],
['spawnTriggerParameter','Spawn trigger name','t',0,0,0,'The trigger set on spawn.'],
['spawnTriggerFirstRewardOnly','First reward only','b',0,0,0,'Only trigger the run\'s first reward.']]},
{h:'Reference',shut:1,f:[],ref:[
['Object references','spawnPoint, cloudCenter, scoreCounter, cloudLabel, the animators and particle systems are scene objects, so they are not in the JSON. Drag the three anchors in the preview.'],
['PlayRewardFly overrides','A C3 PlayRewardFly call can override count, cashoutDelay (duration), cashoutStagger (stagger), cloudRadius (spreadRadius), cashoutMaxTime, targetIsMovingObject, flyToCloudMin/Max and cashoutFlyMin/Max. Presets show the prefab values, before any override.'],
['RewardFlyToTarget','Holds this config. Its first enable is skipped; later enables, or PlayNow(), play it. coinCashoutDestinationEffect is moved onto scoreCounter each play; cloudAnimator gets the textVariable value as RewardValue.']]}
];
const FT={};SEC.forEach(s=>s.f.forEach(f=>FT[f[0]]=f[2]));

/* ---------- presets + state ---------- */
const PRESETS=PREFAB.map(p=>({id:'prefab:'+p.name,label:`${p.name}  ·  ${p.key}`,group:'RewardFlyingVFXManager.prefab',cfg:null,src:{...p.cfg,rewardKey:p.key},demo:{hasDest:p.hasDest,hasDeath:p.hasDeath},anchors:p.anchors}));
/* presets go through the import normaliser once its helpers exist (see boot) */
PRESETS.push({id:'defaults',label:'Code defaults (RewardFlyConfig)',group:'Other',cfg:clone(DEF),demo:{hasDest:true,hasDeath:false},anchors:{spawnPoint:[0,0],cloudCenter:[0,2]}});
let imported=[];
let cfg,base,baseId,D={...DDEF},A={spawn:{x:0,y:0},cloud:{x:0,y:2},target:{x:1.6,y:6}},cam={x:0,y:3,h:12};
const save=()=>{try{localStorage.setItem('rewardFlyTuner.v2',JSON.stringify({cfg,baseId,D,A,cam,imported}))}catch(e){}};
const allPresets=()=>PRESETS.concat(imported);
const findPreset=id=>allPresets().find(p=>p.id===id);

/* ---------- math ---------- */
const clamp01=v=>v<0?0:v>1?1:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
const bounceOut=p=>{const n=7.5625,d=2.75;if(p<1/d)return n*p*p;if(p<2/d)return n*(p-=1.5/d)*p+.75;if(p<2.5/d)return n*(p-=2.25/d)*p+.9375;return n*(p-=2.625/d)*p+.984375};
const BASE={Sine:p=>1-Math.cos(p*Math.PI/2),Quad:p=>p*p,Cubic:p=>p**3,Quart:p=>p**4,Quint:p=>p**5,Expo:p=>p<=0?0:2**(10*(p-1)),Circ:p=>1-Math.sqrt(Math.max(0,1-p*p)),Elastic:p=>p<=0||p>=1?p:-(2**(10*(p-1)))*Math.sin((p-1.075)*2*Math.PI/.3),Bounce:p=>1-bounceOut(1-p)};
function ease(name,p,s=1.70158){p=clamp01(p);if(name==='Linear')return p;const m=/^(InOut|In|Out)(.+)$/.exec(name);if(!m)return p;const f=m[2]==='Back'?q=>q*q*((s+1)*q-s):BASE[m[2]];if(!f)return p;if(m[1]==='In')return f(p);if(m[1]==='Out')return 1-f(1-p);return p<.5?f(p*2)/2:1-f((1-p)*2)/2}
function evalCurve(k,t){if(!k||!k.length)return 0;if(t<=k[0][0])return k[0][1];const L=k[k.length-1];if(t>=L[0])return L[1];for(let i=0;i<k.length-1;i++){const a=k[i],b=k[i+1];if(t<=b[0]){const d=b[0]-a[0];if(d<=0)return b[1];const s=(t-a[0])/d,s2=s*s,s3=s2*s;return(2*s3-3*s2+1)*a[1]+(s3-2*s2+s)*a[3]*d+(-2*s3+3*s2)*b[1]+(s3-s2)*b[2]*d}}return L[1]}

/* ---------- tween / timer engine ---------- */
let T=0,R=null,paused=false,score=0,bump=0,flash=0,lastSpan=3;
const FDT=.02;let acc=0;
let tweens=[],timers=[],routines=[],parts=[];
const dest={on:false};
const after=(d,fn)=>timers.push({at:T+Math.max(0,d),fn});
function tween(o){o.el=-(o.delay||0);o.alive=true;tweens.push(o);return o}
const VIS=['bob','drift','vs','vp'];
function kill(r,layers){for(const t of tweens)if(t.r===r&&(!layers||layers.includes(t.layer)))t.alive=false}
function updTweens(dt){
 for(const t of tweens){if(!t.alive)continue;t.el+=dt;if(t.el<0)continue;
  if(!t.started){t.started=true;t.start&&t.start()}
  if(t.loop){const c=t.el/Math.max(.001,t.dur),k=Math.floor(c);let p=c-k;if(k%2)p=1-p;t.upd(ease(t.ease,p));continue}
  const raw=t.dur>0?Math.min(1,t.el/t.dur):1;t.upd(ease(t.ease,raw,t.ov),raw);
  if(raw>=1){t.alive=false;t.done&&t.done()}}
 tweens=tweens.filter(t=>t.alive);
}
const tgt=()=>D.moveTarget?{x:A.target.x+Math.sin(T*1.1)*1.5,y:A.target.y+Math.sin(T*.7)*.6}:A.target;
let cloudRot=0;
function orientCloud(){const t=tgt(),dx=t.x-A.cloud.x,dy=t.y-A.cloud.y;if(dx*dx+dy*dy<1e-6)return;cloudRot=Math.atan2(dy,dx)-Math.PI/2}
function vis(r){const cs=Math.cos(r.rot),sn=Math.sin(r.rot),lx=r.lx,ly=r.ly*r.st;return{x:r.hx+r.gx+lx*cs-ly*sn,y:r.hy+r.gy+lx*sn+ly*cs}}
function mark(k){if(!R)return;const e=R.ev;if(!e[k])e[k]=[T,T];else e[k][1]=T}
const aim=(r,x,y)=>{if(x*x+y*y<1e-10)return;r.rot=Math.atan2(y,x)-Math.PI/2};

/* ---------- the effect (mirrors RewardFlyManager) ---------- */
function play(){
 tweens=[];timers=[];routines=[];dest.on=false;T=0;acc=0;score=0;flash=0;cloudRot=0;
 const c=clone(cfg);
 const run={cfg:c,rewards:[],all:[],total:0,bursts:0,radius:0,sc:0,cloudCount:0,spots:[],shown:[],cashingOut:false,departed:0,lead:null,firstHit:false,lastFired:false,labelOn:false,labelOff:false,lab:0,ev:{},onLastAt:null};
 R=run;
 if(c.orientCloudToTarget)orientCloud();
 let first=0,has=false;
 for(const b of c.bursts)if(b.cycles>0){run.total+=Math.max(0,b.count)*b.cycles;run.bursts++;if(!has||b.startTime<first){first=b.startTime;has=true}}
 run.radius=runRadius(c,run.total);
 for(const b of c.bursts)runBurst(run,b);
 if(c.cashoutOnCloudArrival)after(.016,()=>tryLast(run));
 else after(Math.max(0,first)+c.cashoutDelay,()=>cashout(run));
}
const runRadius=(c,n)=>c.cloudRadius*(c.cloudRadiusByCount.length?evalCurve(c.cloudRadiusByCount,n):1);
function runBurst(run,b){
 if(b.cycles<=0)return;
 const iv=Math.max(b.interval,1/60),st=Math.max(0,b.startTime);
 for(let k=0;k<b.cycles;k++)after(st+k*iv,()=>{for(let i=0;i<b.count;i++)spawn(run);if(k===b.cycles-1){run.bursts--;tryLast(run)}});
}
function cloudSpot(run,c){
 const a=Math.random()*Math.PI*2;let rad;
 if(c.cloudShape==='Ring')rad=run.radius;
 else{const fill=(run.cloudCount+Math.random())/Math.max(1,run.total);const disk=run.radius*lerp(c.startFillFraction,1,clamp01(fill));rad=disk*Math.random()**lerp(.5,1,c.cloudCenterBias)}
 return{x:Math.cos(a)*rad,y:Math.sin(a)*rad};
}
const minSq=(s,p)=>s.reduce((m,q)=>Math.min(m,(q.x-p.x)**2+(q.y-p.y)**2),Infinity);
function startGravity(r,vx,vy,fs,el){r.gOn=true;r.gx=r.gy=0;r.gvx=vx;r.gvy=vy;r.gfs=fs;r.gel=el}
function spawn(run){
 const c=run.cfg,o=A.spawn;mark('spawn');
 const r={hx:o.x,hy:o.y,rot:0,st:1,gx:0,gy:0,gvx:0,gvy:0,gfs:0,gel:0,gOn:false,lx:0,ly:0,vs:0,br:1,al:1,hidden:false,homing:false,dead:false,trail:[],vx:0,vy:0,lp:null,dp:false};
 run.rewards.push(r);run.all.push(r);
 const sortT=run.total>1?clamp01(run.sc/(run.total-1)):1;
 r.scale=lerp(c.scaleBySortingMin,c.scaleBySortingMax,sortT);r.order=run.sc;run.sc++;
 if(c.singleRewardUntilCashout&&!c.cashoutOnCloudArrival&&!run.cashingOut){
  if(!run.lead){run.lead=r;r.order=run.total+1;r.scale=c.scaleBySortingMax}
  else{r.hidden=true;return}
 }
 if(c.simulateGravity)startGravity(r,0,0,0,0);
 let ct=null;
 if(!run.cashingOut){
  let spot=cloudSpot(run,c);
  if(c.evenCloudSpread){let best=minSq(run.spots,spot);for(let i=1;i<10;i++){const cand=cloudSpot(run,c),d=minSq(run.spots,cand);if(d>best){best=d;spot=cand}}run.spots.push(spot)}
  run.shown.push({x:A.cloud.x+spot.x,y:A.cloud.y+spot.y});
  run.cloudCount++;
  ct={x:A.cloud.x+spot.x,y:A.cloud.y+spot.y};
  const eT=run.radius>0?clamp01(Math.hypot(spot.x,spot.y)/run.radius):0;
  r.scale*=lerp(c.scaleInner,c.scaleOuter,eT);
 }
 r.vs=r.scale*c.spawnScaleFrom;
 {let f;tween({r,layer:'vs',dur:c.spawnScaleDuration,ease:c.spawnScaleEase,start(){f=r.vs},upd(e){r.vs=f+(r.scale-f)*e}})}
 idle(run,r);
 if(run.cashingOut){toCounter(run,r);return}
 if(c.orientRewardToMovement)aim(r,ct.x-r.hx,ct.y-r.hy);
 const fd=rand(c.flyToCloudMin,c.flyToCloudMax);let sx,sy;
 r.fly=tween({r,layer:'fly',dur:fd,delay:Math.max(0,c.spawnHoldTime),ease:c.flyToCloudEase,
  start(){sx=r.hx;sy=r.hy;if(c.simulateGravity&&c.gravityCarry>0&&fd>0){r.gvx+=(ct.x-sx)/fd*c.gravityCarry;r.gvy+=(ct.y-sy)/fd*c.gravityCarry}},
  upd(e){r.hx=sx+(ct.x-sx)*e;r.hy=sy+(ct.y-sy)*e},
  done(){mark('land');run.labelOn=true;if(c.cashoutOnCloudArrival){r.fly=null;toCounter(run,r)}}});
}
function idle(run,r){
 const c=run.cfg,bh=c.bobAmplitude/2,dh=c.driftAmplitude/2;r.lx=-dh;r.ly=-bh;
 if(c.bobAmplitude>0){const d=Math.max(.01,rand(c.bobDurationMin,c.bobDurationMax));const t=tween({r,layer:'bob',dur:d,ease:c.bobEase,loop:1,upd(e){r.ly=-bh+2*bh*e}});t.el=rand(0,2*d)}
 if(c.driftAmplitude>0){const d=Math.max(.01,rand(c.driftDurationMin,c.driftDurationMax));const t=tween({r,layer:'drift',dur:d,ease:'InOutSine',loop:1,upd(e){r.lx=-dh+2*dh*e}});t.el=rand(0,2*d)}
}
const spread=(s,dc,n)=>{let t=0;for(let i=1;i<n;i++){t+=s;s*=dc}return t};
function fitStagger(c,n){const s=c.cashoutStagger;if(c.cashoutMaxTime<=0)return s;const sp=spread(s,c.cashoutStaggerDecay,n);return sp>c.cashoutMaxTime?s*(c.cashoutMaxTime/sp):s}
function cashout(run){
 if(run.cashingOut)return;run.cashingOut=true;mark('cashout');
 const c=run.cfg;let snap=run.rewards.slice();
 const pull=()=>{const i=run.lead?snap.indexOf(run.lead):-1;if(i>=0){snap.splice(i,1);return true}return false};
 if(pull())snap.push(run.lead);
 const from=c.cashoutCenterFirst?A.cloud:c.cashoutClosestFirst?tgt():null;
 if(from){const leadLast=pull();const j=c.cashoutOrderJitter*run.radius*2;const key=new Map(snap.map(r=>{const p=vis(r);return[r,Math.hypot(p.x-from.x,p.y-from.y)+Math.random()*j]}));snap.sort((a,b)=>key.get(a)-key.get(b));if(leadLast)snap.push(run.lead)}
 let stg=fitStagger(c,snap.length),next=0,el=0,i=0;
 const ro={step(dt){el+=dt;while(i<snap.length){const r=snap[i];if(r.dead){i++;continue}if(el<next)return false;toCounter(run,r);i++;next+=stg;stg*=c.cashoutStaggerDecay}tryLast(run);return true}};
 if(!ro.step(0))routines.push(ro);
}
function toCounter(run,r){
 const c=run.cfg;mark('launch');
 if(r.hidden){r.hidden=false;kill(r,VIS);if(run.lead&&!run.lead.dead){const p=vis(run.lead);r.hx=p.x;r.hy=p.y}r.lx=r.ly=0;r.vs=r.scale;r.lp=null;
  if(c.simulateGravity&&run.lead)startGravity(r,run.lead.gvx,run.lead.gvy,run.lead.gfs,run.lead.gel)}
 if(r.gOn&&!c.vanishTowardTarget){r.gOn=false;let fx,fy;tween({r,layer:'g',dur:c.cashoutFlyMin,ease:'InOutSine',start(){fx=r.gx;fy=r.gy},upd(e){r.gx=fx*(1-e);r.gy=fy*(1-e)}})}
 kill(r,['fly','bob','drift']);r.fly=null;
 run.labelOn=true;run.departed++;if(run.departed>=run.total)run.labelOff=true;
 if(c.cashoutEndScale!==1||c.vanishTowardTarget)kill(r,VIS);
 if(r.lx||r.ly){let fx,fy;tween({r,layer:'vp',dur:.1,ease:'OutQuad',start(){fx=r.lx;fy=r.ly},upd(e){r.lx=fx*(1-e);r.ly=fy*(1-e)}})}
 if(c.vanishTowardTarget)vanish(run,r);
 else if(c.targetIsMovingObject){
  r.homing=true;r.hsx=r.hx;r.hsy=r.hy;r.hel=0;r.hdur=rand(c.cashoutFlyMin,c.cashoutFlyMax);
  if(c.movingTargetFullFlightDistance>0){const t=tgt();r.hdur*=clamp01(Math.hypot(t.x-r.hsx,t.y-r.hsy)/c.movingTargetFullFlightDistance)}
  r.nph=Math.random()*Math.PI*2;r.nfr=c.movingTargetNoiseFrequency*rand(.8,1.25);r.nam=c.movingTargetNoiseAmplitude*rand(.6,1);
  schedDeath(run,r,r.hdur);
 } else {
  const d=rand(c.cashoutFlyMin,c.cashoutFlyMax);schedDeath(run,r,d);
  const t=tgt(),tx=t.x,ty=t.y;let fx,fy;
  tween({r,layer:'hm',dur:d,ease:c.cashoutEase,ov:.4,start(){fx=r.hx;fy=r.hy},upd(e){r.hx=fx+(tx-fx)*e;r.hy=fy+(ty-fy)*e},done(){ret(run,r)}});
  if(c.cashoutEndScale!==1){let f;tween({r,layer:'vs',dur:d,ease:'Linear',start(){f=r.vs},upd(e){r.vs=f+(r.scale*c.cashoutEndScale-f)*e}})}
 }
}
function vanish(run,r){
 const c=run.cfg,dur=rand(c.cashoutFlyMin,c.cashoutFlyMax),sx=r.hx,sy=r.hy,t=tgt();
 let ex=sx,ey=sy;const dx=t.x-sx,dy=t.y-sy,m=Math.hypot(dx,dy);
 if(m>0){const d=Math.min(Math.max(0,c.vanishTravelDistance),m);ex+=dx/m*d;ey+=dy/m*d}
 const moves=(ex-sx)**2+(ey-sy)**2>1e-8;
 if(moves&&c.orientRewardToMovement)aim(r,ex-sx,ey-sy);
 const j=clamp01(c.vanishTimeJitter),md=dur*rand(1-j,1);schedDeath(run,r,md);
 const sd=md*rand(1-j,1),bf=Math.max(.01,rand(1-j,1));
 if(moves){let fx,fy;tween({r,layer:'hm',dur:md,ease:c.vanishEase,start(){fx=r.hx;fy=r.hy},upd(e){r.hx=fx+(ex-fx)*e;r.hy=fy+(ey-fy)*e}})}
 {let f;tween({r,layer:'vs',dur:sd,ease:'OutQuad',start(){f=r.vs},upd(e){r.vs=f+(r.scale*c.vanishEndScale-f)*e}})}
 tween({r,layer:'col',dur:md,ease:'Linear',upd(e){r.br=c.vanishBrightnessCurve.length?evalCurve(c.vanishBrightnessCurve,clamp01(e/bf)):1;r.al=c.vanishAlphaCurve.length?evalCurve(c.vanishAlphaCurve,e):1},done(){ret(run,r)}});
}
function homing(run,fdt){
 const c=run.cfg,t=tgt(),max=c.movingTargetMaxSpeed>0?c.movingTargetMaxSpeed*fdt:0;
 for(const r of run.rewards.slice().reverse()){
  if(!r.homing)continue;
  r.hel+=fdt;const tt=r.hdur>0?clamp01(r.hel/r.hdur):1;let arr=tt>=1;
  if(c.cashoutEndScale!==1)r.vs=r.scale*lerp(1,c.cashoutEndScale,tt);
  const px=r.hx,py=r.hy;let x,y;
  if(arr){x=t.x;y=t.y}else{const e=ease(c.cashoutEase,tt);x=r.hsx+(t.x-r.hsx)*e;y=r.hsy+(t.y-r.hsy)*e;
   if(r.nam){let dx=t.x-r.hsx,dy=t.y-r.hsy;const m=Math.hypot(dx,dy);if(m>1e-3){dx/=m;dy/=m;const o=r.nam*Math.sin(Math.PI*tt)*Math.sin(r.hel*r.nfr*Math.PI*2+r.nph);x+=-dy*o;y+=dx*o}}}
  if(max>0){const ddx=x-r.hx,ddy=y-r.hy,dl=Math.hypot(ddx,ddy);if(dl>max){x=r.hx+ddx/dl*max;y=r.hy+ddy/dl*max;arr=false}}
  r.hx=x;r.hy=y;
  const sx=x-px,sy=y-py,dist=Math.hypot(sx,sy),str=c.movingTargetMaxStretch>1&&c.movingTargetStretchAtSpeed>0;
  if((c.orientRewardToMovement||str)&&dist>=1e-5){if(c.orientRewardToMovement)aim(r,sx,sy);if(str)r.st=lerp(1,c.movingTargetMaxStretch,clamp01(dist/fdt/c.movingTargetStretchAtSpeed))}
  if(!arr&&c.movingTargetMaxLifetime>0&&r.hel>=c.movingTargetMaxLifetime)arr=true;
  if(arr){r.homing=false;ret(run,r)}
 }
}
function schedDeath(run,r,fd){
 const c=run.cfg;r.dp=D.hasDeath&&Math.random()<c.deathParticleChance;
 if(!r.dp||c.deathParticleTimeOffset>=0)return;
 tween({r,layer:'dp',dur:Math.max(0,fd+c.deathParticleTimeOffset),ease:'Linear',upd(){},done(){if(!r.dp)return;r.dp=false;emitDeath(c,vis(r),r.vx,r.vy)}});
}
function emitDeath(c,p,vx,vy){const n=Math.max(1,c.deathParticleCount),k=c.deathParticleInheritVelocity;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=rand(.6,1.8);parts.push({x:p.x,y:p.y,vx:Math.cos(a)*s+vx*k,vy:Math.sin(a)*s+vy*k,life:.5,max:.5,col:'#fff6c8',sz:3.5})}}
function ret(run,r){
 if(!run.firstHit){run.firstHit=true;if(D.hasDest)dest.on=true}
 mark('arrive');
 if(r.dp){r.dp=false;const p=vis(r),vx=r.vx,vy=r.vy,c=run.cfg;if(c.deathParticleTimeOffset>0)after(c.deathParticleTimeOffset,()=>emitDeath(c,p,vx,vy));else emitDeath(c,p,vx,vy)}
 score++;bump=1;
 const i=run.rewards.indexOf(r);if(i>=0)run.rewards.splice(i,1);r.dead=true;kill(r);tryLast(run);
}
function tryLast(run){
 if(run.lastFired)return;
 if(!run.cashingOut&&!run.cfg.cashoutOnCloudArrival)return;
 if(run.bursts>0||run.rewards.length>0)return;
 run.lastFired=true;if(run.labelOn)run.labelOff=true;mark('done');
 if(run.cfg.destinationParticleStopDelay>0)after(run.cfg.destinationParticleStopDelay,()=>dest.on=false);else dest.on=false;
 after(run.cfg.onLastRewardDelay,()=>{if(R!==run)return;flash=1;run.onLastAt=T;mark('onLast')});
}
function step(dt){
 T+=dt;
 const due=timers.filter(t=>t.at<=T).sort((a,b)=>a.at-b.at);
 if(due.length){timers=timers.filter(t=>t.at>T);for(const t of due)t.fn()}
 routines=routines.filter(ro=>!ro.step(dt));
 updTweens(dt);
 acc+=dt;
 while(acc>=FDT){acc-=FDT;if(R&&!R.lastFired&&R.cfg.targetIsMovingObject){if(R.cfg.orientCloudToTarget)orientCloud();if(R.cashingOut||R.cfg.cashoutOnCloudArrival)homing(R,FDT)}}
 if(R){
  const c=R.cfg,damp=Math.exp(-Math.max(0,c.gravityDrag)*dt),mx=c.gravityMaxOffset,hasC=c.gravityOverTime.length>0;
  for(const r of R.rewards){
   if(c.simulateGravity&&r.gOn){r.gel+=dt;const g=hasC?evalCurve(c.gravityOverTime,r.gel):0;r.gfs+=g*dt;r.gvx*=damp;r.gvy*=damp;r.gx+=r.gvx*dt;r.gy+=(r.gvy-r.gfs)*dt;
    if(mx>0&&r.gx*r.gx+r.gy*r.gy>mx*mx){const m=Math.hypot(r.gx,r.gy),nx=r.gx/m,ny=r.gy/m;r.gx=nx*mx;r.gy=ny*mx;const out=r.gvx*nx+r.gvy*ny;if(out>0){r.gvx-=nx*out;r.gvy-=ny*out}if(ny<0)r.gfs=0}}
   if(!r.hidden&&dt>0){const p=vis(r);if(r.lp){r.vx=(p.x-r.lp.x)/dt;r.vy=(p.y-r.lp.y)/dt}r.lp=p;if(D.trails){r.trail.push(p);if(r.trail.length>14)r.trail.shift()}}
  }
  R.lab=clamp01(R.lab+(R.labelOn&&!R.labelOff?1:-1)*dt*6);
 }
 if(dest.on){const t=tgt();if(Math.random()<dt*50)parts.push({x:t.x+rand(-.15,.15),y:t.y,vx:rand(-1.3,1.3),vy:rand(.6,2.2),life:.6,max:.6,col:'#ffd76a',sz:3})}
 for(const p of parts){p.life-=dt;p.vy-=2.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
 parts=parts.filter(p=>p.life>0);
 bump=Math.max(0,bump-dt*5);flash=Math.max(0,flash-dt*1.5);
 if(D.auto&&R&&R.onLastAt!=null&&T>R.onLastAt+1)play();
}

/* ---------- sprites ---------- */
function sprite(draw){const c=document.createElement('canvas');c.width=c.height=96;draw(c.getContext('2d'));return c}
function coin(c0,c1,c2,rim,emb){return sprite(g=>{const rg=g.createRadialGradient(38,34,4,48,48,46);rg.addColorStop(0,c0);rg.addColorStop(.45,c1);rg.addColorStop(1,c2);g.fillStyle=rg;g.beginPath();g.arc(48,48,44,0,7);g.fill();g.lineWidth=5;g.strokeStyle=rim;g.stroke();g.lineWidth=3;g.globalAlpha=.5;g.beginPath();g.arc(48,48,32,0,7);g.stroke();g.globalAlpha=1;g.fillStyle=emb;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?9:20;g.lineTo(48+Math.cos(a)*rr,48+Math.sin(a)*rr)}g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(34,30,12,6,-.6,0,7);g.fill()})}
const SPR={
 gold:coin('#fff6c2','#ffcf3d','#d88a00','#a45f00','#e49a06'),
 blue:coin('#e2f2ff','#4aa8ff','#1452c8','#0d3c99','#2a79e6'),
 purple:coin('#f6e6ff','#b66bff','#6b1fc4','#4c1291','#8c3ae6'),
 shield:sprite(g=>{const lg=g.createLinearGradient(20,8,76,88);lg.addColorStop(0,'#e9f1ff');lg.addColorStop(.5,'#8fb3e8');lg.addColorStop(1,'#3d5f9e');g.fillStyle=lg;g.beginPath();g.moveTo(48,6);g.lineTo(84,18);g.quadraticCurveTo(84,66,48,90);g.quadraticCurveTo(12,66,12,18);g.closePath();g.fill();g.lineWidth=5;g.strokeStyle='#2a4479';g.stroke();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(48,16);g.lineTo(48,78);g.quadraticCurveTo(22,60,22,24);g.closePath();g.fill()}),
 charge:sprite(g=>{const rg=g.createRadialGradient(48,48,4,48,48,46);rg.addColorStop(0,'#f3fbff');rg.addColorStop(.5,'#46c8ff');rg.addColorStop(1,'rgba(30,120,255,0)');g.fillStyle=rg;g.beginPath();g.arc(48,48,46,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(54,14);g.lineTo(30,52);g.lineTo(46,52);g.lineTo(40,82);g.lineTo(66,42);g.lineTo(50,42);g.closePath();g.fill()}),
 ball:sprite(g=>{const rg=g.createRadialGradient(36,32,4,48,48,46);rg.addColorStop(0,'#ffffff');rg.addColorStop(.4,'#7fb2ff');rg.addColorStop(1,'#1b3f9c');g.fillStyle=rg;g.beginPath();g.arc(48,48,42,0,7);g.fill()})
};
const kindOf=k=>/purple/.test(k)?'purple':/blue/.test(k)?'blue':/shield/.test(k)?'shield':/charge/.test(k)?'charge':/ball/.test(k)?'ball':'gold';
const glow=sprite(g=>{const rg=g.createRadialGradient(48,48,0,48,48,48);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(.5,'rgba(255,240,190,.7)');rg.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=rg;g.fillRect(0,0,96,96)});

/* ---------- drawing ---------- */
const cv=document.getElementById('st'),ctx=cv.getContext('2d');let W=0,H=0,K=1,dpr=1;
const COIN=.45;
const P=(x,y)=>[W/2+(x-cam.x)*K,H/2-(y-cam.y)*K];
function resize(){dpr=Math.min(2,window.devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
const roStage=new ResizeObserver(resize);roStage.observe(cv);
function label(s,x,y,col,bg,size,align){ctx.font=`500 ${size||12.5}px Inter,system-ui,sans-serif`;const w=ctx.measureText(s).width,pad=7,h=20;let lx=align==='left'?x:align==='right'?x-w-pad*2:x-w/2-pad;ctx.fillStyle=bg||'rgba(255,255,255,.07)';ctx.beginPath();ctx.roundRect(lx,y-h/2,w+pad*2,h,6);ctx.fill();ctx.fillStyle=col||'rgba(226,232,245,.8)';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(s,lx+pad,y+.5);ctx.textBaseline='alphabetic'}
function handle(x,y,col){ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(x-14,y);ctx.lineTo(x-5,y);ctx.moveTo(x+5,y);ctx.lineTo(x+14,y);ctx.moveTo(x,y-14);ctx.lineTo(x,y-5);ctx.moveTo(x,y+5);ctx.lineTo(x,y+14);ctx.stroke()}
function draw(){
 if(!W||!H)return;
 ctx.setTransform(dpr,0,0,dpr,0,0);K=H/cam.h;
 ctx.fillStyle='#151922';ctx.fillRect(0,0,W,H);
 // grid
 const step=K>22?1:K>6?5:10,x0=cam.x-W/2/K,x1=cam.x+W/2/K,y0=cam.y-cam.h/2,y1=cam.y+cam.h/2;
 ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.045)';ctx.beginPath();
 for(let x=Math.ceil(x0/step)*step;x<=x1;x+=step){const [px]=P(x,0);ctx.moveTo(Math.round(px)+.5,0);ctx.lineTo(Math.round(px)+.5,H)}
 for(let y=Math.ceil(y0/step)*step;y<=y1;y+=step){const [,py]=P(0,y);ctx.moveTo(0,Math.round(py)+.5);ctx.lineTo(W,Math.round(py)+.5)}
 ctx.stroke();
 const [gx,gy]=P(A.cloud.x,A.cloud.y),rad=(R?R.radius:runRadius(cfg,1))*K;
 const halo=ctx.createRadialGradient(gx,gy,0,gx,gy,Math.max(rad*1.8,60));halo.addColorStop(0,'rgba(125,152,255,.13)');halo.addColorStop(1,'rgba(125,152,255,0)');ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
 ctx.setLineDash([5,6]);ctx.strokeStyle='rgba(160,180,255,.45)';ctx.lineWidth=1.25;ctx.beginPath();ctx.arc(gx,gy,rad,0,7);ctx.stroke();
 if(cfg.cloudShape==='Circle'&&cfg.startFillFraction<1){ctx.strokeStyle='rgba(160,180,255,.18)';ctx.beginPath();ctx.arc(gx,gy,rad*cfg.startFillFraction,0,7);ctx.stroke()}
 ctx.setLineDash([]);
 ctx.save();ctx.translate(gx,gy);ctx.rotate(-cloudRot);ctx.strokeStyle='rgba(160,180,255,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-22);ctx.moveTo(-5,-17);ctx.lineTo(0,-22);ctx.lineTo(5,-17);ctx.stroke();ctx.restore();
 handle(gx,gy,'rgba(160,180,255,.9)');label('cloudCenter',gx,gy+26);
 if(D.spots&&R){ctx.fillStyle='rgba(120,230,255,.8)';for(const s of R.shown){const [x,y]=P(s.x,s.y);ctx.fillRect(x-2,y-2,4,4)}}
 const [sx,sy]=P(A.spawn.x,A.spawn.y);
 handle(sx,sy,'rgba(255,170,120,.9)');label('spawnPoint',sx,sy+26);
 // target counter
 const spr=SPR[kindOf(cfg.rewardKey)],t=tgt(),[tx,ty]=P(t.x,t.y),sc=1+bump*.1+flash*.2;
 ctx.save();ctx.translate(tx,ty);ctx.scale(sc,sc);
 if(flash>0){ctx.globalAlpha=flash;ctx.drawImage(glow,-56,-56,112,112);ctx.globalAlpha=1}
 ctx.fillStyle='#0b0e15';ctx.strokeStyle=flash>0?'#ffd76a':'rgba(125,152,255,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-19,-17,100,34,17);ctx.fill();ctx.stroke();
 ctx.drawImage(spr,-15,-15,30,30);ctx.font='600 15px Inter,system-ui,sans-serif';ctx.fillStyle='#f3f5fb';ctx.textAlign='center';ctx.fillText(String(score),48,5.5);
 ctx.restore();
 label(flash>0?'OnLastReward':'target',tx+31,ty+34,flash>0?'#ffd76a':undefined);
 const list=R?R.all.filter(r=>!r.dead&&!r.hidden).sort((a,b)=>a.order-b.order):[];
 if(D.trails){ctx.strokeStyle='rgba(255,210,90,.35)';ctx.lineWidth=2;for(const r of list){if(r.trail.length<2)continue;ctx.beginPath();r.trail.forEach((p,i)=>{const [x,y]=P(p.x,p.y);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()}}
 const rs=R?SPR[kindOf(R.cfg.rewardKey)]:spr;
 for(const r of list){
  const p=vis(r),[x,y]=P(p.x,p.y),s=COIN*K*Math.max(0,r.vs);if(s<.5||r.al<=0)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(-r.rot);ctx.scale(1,r.st);ctx.globalAlpha=clamp01(r.al);
  ctx.drawImage(rs,-s/2,-s/2,s,s);
  if(r.br>1){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp01(r.al)*clamp01((r.br-1)/1.7);ctx.drawImage(glow,-s,-s,s*2,s*2)}
  ctx.restore();
 }
 for(const q of parts){const [x,y]=P(q.x,q.y),a=clamp01(q.life/q.max);ctx.globalAlpha=a;ctx.fillStyle=q.col;ctx.beginPath();ctx.arc(x,y,q.sz*(.5+a*.5),0,7);ctx.fill()}
 ctx.globalAlpha=1;
 if(R&&R.lab>0){ctx.save();ctx.translate(gx,gy);ctx.rotate(-cloudRot);ctx.translate(0,-(rad+26));const e=ease('OutBack',R.lab);ctx.scale(e,e);ctx.font='600 22px "Space Grotesk",Inter,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#151922';const s='+'+R.total;ctx.strokeText(s,0,8);ctx.fillStyle='#ffd76a';ctx.fillText(s,0,8);ctx.restore()}
 const live=R?R.rewards.filter(r=>!r.hidden).length:0;
 label(`${cfg.rewardKey}  ·  ${R?R.total:0} rewards  ·  ${live} on screen`,12,20,undefined,undefined,12.5,'left');
 label(paused?'Paused':`${T.toFixed(2)} s`,W-12,20,paused?'#ffd76a':undefined,undefined,12.5,'right');
}

/* ---------- camera ---------- */
function fit(){
 const r=runRadius(cfg,totalOf(cfg)),t=A.target;
 const xs=[A.spawn.x,A.cloud.x-r,A.cloud.x+r,t.x-.6,t.x+2.4],ys=[A.spawn.y-.8,A.cloud.y-r-.6,A.cloud.y+r+.9,t.y-.8,t.y+.6];
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),asp=(W||1)/(H||1);
 cam.x=(minX+maxX)/2;cam.y=(minY+maxY)/2;cam.h=Math.max(6,(maxY-minY)*1.2,(maxX-minX)*1.2/asp);
}
const totalOf=c=>c.bursts.reduce((s,b)=>s+(b.cycles>0?Math.max(0,b.count)*b.cycles:0),0);
function placeAnchors(p){
 const a=p.anchors||{},so=a.spawnPoint||[0,0],co=a.cloudCenter||[0,2],r=runRadius(p.cfg,totalOf(p.cfg));
 A.spawn={x:so[0],y:so[1]};A.cloud={x:co[0],y:co[1]};
 A.target={x:co[0]+1.8,y:co[1]+Math.max(3.2,r+2.4)};
}

/* ---------- timeline ---------- */
const TL=[['Spawning','spawn'],['Flying to cloud',['spawn','land']],['In the cloud',['land','launch']],['Cashout launches','launch'],['Flying to target',['launch','arrive']],['OnLastReward','onLast']];
const tlEl=document.getElementById('tl');
tlEl.innerHTML=TL.map(([n],i)=>`<span>${n}</span><div class="tk"><i id="tb${i}"></i><b id="tp${i}"></b></div><span class="tm" id="tt${i}"></span>`).join('');
function rng(k){if(!R)return null;const e=R.ev;if(typeof k==='string')return e[k]||null;const a=e[k[0]],b=e[k[1]];if(!a)return null;return[a[0],b?b[1]:a[0]]}
function drawTL(){
 const span=Math.max(lastSpan,T+.2);
 TL.forEach(([,k],i)=>{const r=rng(k),b=document.getElementById('tb'+i),m=document.getElementById('tt'+i);
  if(r){b.style.display='';b.style.left=(r[0]/span*100)+'%';b.style.width=(Math.max(0,r[1]-r[0])/span*100)+'%';m.textContent=r[1]-r[0]<.005?r[0].toFixed(2)+' s':r[0].toFixed(2)+'–'+r[1].toFixed(2)+' s'}
  else{b.style.display='none';m.textContent='–'}
  document.getElementById('tp'+i).style.left=Math.min(100,T/span*100)+'%'});
 if(R&&R.onLastAt!=null)lastSpan=Math.max(1,R.onLastAt+.3);
}

/* ---------- inspector ---------- */
const secEl=document.getElementById('secs');
const field=f=>{const [k,l,ty,mn,mx,st,d]=f;let inp='';
 if(ty==='n')inp=`<input type="range" id="r-${k}" data-k="${k}" min="${mn}" max="${mx}" step="${st}" aria-label="${l}"><input class="num" type="number" id="f-${k}" data-k="${k}" step="${st}">`;
 else if(ty==='b')inp=`<input class="sw" type="checkbox" id="f-${k}" data-k="${k}">`;
 else if(ty==='e')inp=`<select class="sel" id="f-${k}" data-k="${k}">${EASES.map(e=>`<option>${e}</option>`).join('')}</select>`;
 else if(ty==='s')inp=`<select class="sel" id="f-${k}" data-k="${k}"><option>Circle</option><option>Ring</option></select>`;
 else if(ty==='t')inp=`<input class="txt" id="f-${k}" data-k="${k}" spellcheck="false" autocomplete="off">`;
 else inp=`<canvas id="c-${k}" data-curve="${k}" aria-label="${l} curve"></canvas><input class="txt mono" id="f-${k}" data-k="${k}" spellcheck="false" placeholder="time value inSlope outSlope; …  (empty = off)">`;
 return `<div class="row${ty==='c'?' cr':''}" id="row-${k}" data-s="${(k+' '+l+' '+d).toLowerCase().replace(/"/g,'')}"><label for="f-${k}"><span class="nm">${l}</span><code>${k}</code></label><div class="in">${inp}</div><p>${d}</p></div>`};
secEl.innerHTML=SEC.map((s,i)=>`<details class="sec" id="sec${i}" ${s.shut?'':'open'}><summary>${s.h}<span class="cnt" id="cnt${i}"></span></summary>${s.n?`<p class="sn">${s.n}</p>`:''}${s.bursts?'<div class="bst" id="bst"></div>':''}${s.f.map(field).join('')}${s.ref?`<dl class="ref">${s.ref.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`:''}</details>`).join('');
const fmtC=k=>k.map(a=>a.map(v=>+(+v).toFixed(4)).join(' ')).join('; ');
const parseC=s=>s.split(';').map(x=>x.trim().split(/[\s,]+/).filter(Boolean).map(Number)).filter(a=>a.length>=2&&a.every(Number.isFinite)).map(a=>[a[0],a[1],a[2]||0,a[3]||0]).sort((a,b)=>a[0]-b[0]);
let rpT=0;const replaySoon=()=>{clearTimeout(rpT);rpT=setTimeout(play,300)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function setP(r){const mn=+r.min,mx=+r.max;r.style.setProperty('--p',((Math.min(mx,Math.max(mn,+r.value))-mn)/(mx-mn)*100)+'%')}
function markChg(){
 SEC.forEach((s,i)=>{let n=0;for(const f of s.f){const ch=!same(cfg[f[0]],base[f[0]]);if(ch)n++;document.getElementById('row-'+f[0]).classList.toggle('chg',ch)}if(s.bursts&&!same(cfg.bursts,base.bursts))n++;document.getElementById('cnt'+i).textContent=n?n+' changed':''});
}
function fill(){
 for(const k in FT){const ty=FT[k],v=cfg[k],f=document.getElementById('f-'+k);
  if(ty==='n'){f.value=v;const r=document.getElementById('r-'+k);r.value=v;setP(r)}else if(ty==='b')f.checked=!!v;else if(ty==='c'){f.value=fmtC(v);drawCurve(k)}else f.value=v}
 renderBursts();markChg();
 for(const k of ['auto','moveTarget','hasDest','hasDeath','spots','trails','desc'])document.getElementById('d-'+k).checked=!!D[k];
 document.body.classList.toggle('nodesc',!D.desc);
 [...document.querySelectorAll('#speed button')].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===D.speed)));
 const p=findPreset(baseId);const bn=document.getElementById('basenote');bn.textContent='';const b=document.createElement('b');b.textContent=p?p.label:'Custom';bn.append('Changes are compared with ',b,'. A blue dot marks each one.');
 document.getElementById('preset').value=baseId;
}
secEl.addEventListener('input',e=>{const el=e.target,k=el.dataset.k;if(!k)return;const ty=FT[k];
 if(ty==='n'){const v=parseFloat(el.value);if(!Number.isFinite(v))return;cfg[k]=v;const r=document.getElementById('r-'+k),f=document.getElementById('f-'+k);if(el===r)f.value=v;else r.value=v;setP(r)}
 else if(ty==='b')cfg[k]=el.checked;else if(ty==='c'){cfg[k]=parseC(el.value);drawCurve(k)}else cfg[k]=el.value;
 markChg();save();replaySoon()});
secEl.addEventListener('toggle',()=>{for(const k in FT)if(FT[k]==='c')drawCurve(k)},true);
/* bursts */
const BF=[['startTime','Start (s)',.05],['count','Count',1],['cycles','Cycles',1],['interval','Interval (s)',.01]];
function renderBursts(){const el=document.getElementById('bst');
 el.innerHTML=cfg.bursts.map((b,i)=>`<div class="br">${BF.map(([k,l,s])=>`<label>${l}<input class="num" type="number" step="${s}" id="b${i}-${k}" data-b="${i}" data-bk="${k}"></label>`).join('')}<button class="btn" type="button" data-rm="${i}" aria-label="Remove burst ${i+1}">Remove</button></div>`).join('')+'<button class="btn" type="button" id="addb">Add burst</button>';
 cfg.bursts.forEach((b,i)=>BF.forEach(([k])=>{document.getElementById(`b${i}-${k}`).value=b[k]}))}
document.getElementById('bst').addEventListener('input',e=>{const el=e.target;if(el.dataset.b==null)return;const v=parseFloat(el.value);if(!Number.isFinite(v))return;cfg.bursts[+el.dataset.b][el.dataset.bk]=v;markChg();save();replaySoon()});
document.getElementById('bst').addEventListener('click',e=>{const t=e.target;if(t.id==='addb')cfg.bursts.push({startTime:0,count:3,cycles:1,interval:.1});else if(t.dataset.rm!=null)cfg.bursts.splice(+t.dataset.rm,1);else return;renderBursts();markChg();save();replaySoon()});
/* curves */
function cview(k,c){const keys=cfg[k],w=c.clientWidth,h=c.clientHeight;let x0=0,x1=1;if(keys.length){x0=Math.min(0,keys[0][0]);x1=Math.max(1,keys[keys.length-1][0])}if(k==='gravityOverTime')x1=Math.max(x1,3);if(k==='cloudRadiusByCount')x1=Math.max(x1,60);
 let y0=0,y1=1;for(let i=0;i<=60;i++){const v=keys.length?evalCurve(keys,x0+(x1-x0)*i/60):0;y0=Math.min(y0,v);y1=Math.max(y1,v)}const pad=(y1-y0)*.12;y0-=pad;y1+=pad;
 return{w,h,X:x=>14+(x-x0)/(x1-x0)*(w-28),Y:y=>h-12-(y-y0)/(y1-y0)*(h-24),iX:p=>x0+(p-14)/(w-28)*(x1-x0),iY:p=>y0+(h-12-p)/(h-24)*(y1-y0),x0,x1}}
const accProbe=document.createElement('i');accProbe.style.color='var(--acc)';accProbe.hidden=true;document.body.append(accProbe);
function drawCurve(k){const c=document.getElementById('c-'+k);if(!c||!c.clientWidth)return;const d=Math.min(2,devicePixelRatio||1);c.width=c.clientWidth*d;c.height=c.clientHeight*d;const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);
 const V=cview(k,c),mut=getComputedStyle(c).color,accC=getComputedStyle(accProbe).color;
 g.clearRect(0,0,V.w,V.h);g.globalAlpha=.4;g.strokeStyle=mut;g.lineWidth=1;g.setLineDash([3,4]);g.beginPath();g.moveTo(V.X(V.x0),V.Y(0));g.lineTo(V.X(V.x1),V.Y(0));g.moveTo(V.X(V.x0),V.Y(1));g.lineTo(V.X(V.x1),V.Y(1));g.stroke();g.setLineDash([]);g.globalAlpha=1;
 g.font='12px Inter,sans-serif';g.fillStyle=mut;g.fillText('0',V.X(V.x0)+2,V.Y(0)-4);g.fillText('1',V.X(V.x0)+2,V.Y(1)-4);g.textAlign='right';g.fillText('x '+(+V.x1.toFixed(2)),V.w-8,V.h-3);g.textAlign='left';
 const keys=cfg[k];if(!keys.length){g.fillText('No keys: curve is off',20,V.h/2);return}
 g.strokeStyle=accC;g.lineWidth=2.25;g.beginPath();for(let i=0;i<=120;i++){const x=V.x0+(V.x1-V.x0)*i/120,px=V.X(x),py=V.Y(evalCurve(keys,x));i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke();
 for(const a of keys){g.fillStyle=accC;g.beginPath();g.arc(V.X(a[0]),V.Y(a[1]),5.5,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(V.X(a[0]),V.Y(a[1]),2.2,0,7);g.fill()}
}
let cd=null;
secEl.addEventListener('pointerdown',e=>{const c=e.target;if(!c.dataset||!c.dataset.curve)return;const k=c.dataset.curve,V=cview(k,c),b=c.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top;let bi=-1,bd=400;cfg[k].forEach((a,i)=>{const d=(V.X(a[0])-mx)**2+(V.Y(a[1])-my)**2;if(d<bd){bd=d;bi=i}});if(bi<0)return;cd={k,i:bi,c,V};c.setPointerCapture(e.pointerId);e.preventDefault()});
secEl.addEventListener('pointermove',e=>{if(!cd)return;const {k,i,c,V}=cd,b=c.getBoundingClientRect(),keys=cfg[k];let x=V.iX(e.clientX-b.left);const lo=i>0?keys[i-1][0]+.001:-1e9,hi=i<keys.length-1?keys[i+1][0]-.001:1e9;x=Math.min(hi,Math.max(lo,x));keys[i][0]=+x.toFixed(3);keys[i][1]=+V.iY(e.clientY-b.top).toFixed(3);document.getElementById('f-'+k).value=fmtC(keys);drawCurve(k);markChg();save();replaySoon()});
const endCd=()=>{cd=null};secEl.addEventListener('pointerup',endCd);secEl.addEventListener('pointercancel',endCd);
const roCurves=new ResizeObserver(()=>{for(const k in FT)if(FT[k]==='c')drawCurve(k)});roCurves.observe(secEl);
/* search */
document.getElementById('q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();
 SEC.forEach((s,i)=>{const sec=document.getElementById('sec'+i);let any=!q||s.h.toLowerCase().includes(q);
  for(const f of s.f){const row=document.getElementById('row-'+f[0]),m=!q||row.dataset.s.includes(q)||s.h.toLowerCase().includes(q);row.classList.toggle('hide',!m);any=any||m}
  if(s.bursts&&q&&'bursts count cycles interval starttime spawn'.includes(q))any=true;
  sec.classList.toggle('hide',!any);if(q&&any)sec.open=true})});

/* ---------- presets, import, export ---------- */
const pre=document.getElementById('preset');
function renderPresets(){pre.textContent='';const groups={};for(const p of allPresets()){(groups[p.group]||(groups[p.group]=[])).push(p)}
 for(const g in groups){const og=document.createElement('optgroup');og.label=g;for(const p of groups[g]){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;og.append(o)}pre.append(og)}}
function loadPreset(id,keepView){const p=findPreset(id);if(!p)return;baseId=id;base=clone(p.cfg);cfg=clone(p.cfg);D={...D,...(p.demo||{})};if(!keepView){if(p.anchors)placeAnchors(p);fit()}fill();save();play()}
pre.addEventListener('change',()=>loadPreset(pre.value));
document.getElementById('reset').addEventListener('click',()=>loadPreset(baseId,true));
function changes(){return Object.keys(DEF).filter(k=>!same(cfg[k],base[k])).map(k=>k==='bursts'?'bursts:\n'+cfg.bursts.map(x=>`  - startTime ${x.startTime}, count ${x.count}, cycles ${x.cycles}, interval ${x.interval}`).join('\n'):FT[k]==='c'?`${k}: ${fmtC(cfg[k])||'(no keys)'}`:`${k}: ${cfg[k]}`)}
const flashBtn=(b,s)=>{const o=b.dataset.o||(b.dataset.o=b.innerHTML);b.textContent=s;setTimeout(()=>b.innerHTML=o,1400)};
document.getElementById('copy').addEventListener('click',async e=>{const b=e.currentTarget,l=changes();try{await navigator.clipboard.writeText(l.length?l.join('\n'):'(no changes from the preset)');flashBtn(b,'Copied')}catch(err){flashBtn(b,'Copy blocked')}});
/* JSON format: Unity field names; eases as names; curves as {time,value,inSlope,outSlope} */
function toJSON(){const c={};for(const k of Object.keys(DEF)){const v=cfg[k];c[k]=FT[k]==='c'?v.map(a=>({time:a[0],value:a[1],inSlope:a[2],outSlope:a[3]})):clone(v)}
 const p=findPreset(baseId);return{format:'reward-fly-config',version:1,name:p?p.label.split('  ·  ')[0]:'Custom',config:c}}
function norm(src){
 const out=clone(DEF),ignored=[];
 for(const k of Object.keys(src)){
  if(!(k in DEF)){ignored.push(k);continue}
  const v=src[k],ty=FT[k];
  if(k==='bursts'){if(Array.isArray(v))out.bursts=v.filter(b=>b&&typeof b==='object').map(b=>({startTime:+b.startTime||0,count:Math.round(+b.count||0),cycles:Math.round(+(b.cycles??1)),interval:+b.interval||0}));continue}
  if(ty==='n'){const n=+v;if(Number.isFinite(n))out[k]=n}
  else if(ty==='b')out[k]=v===true||v===1||v==='1'||v==='true';
  else if(ty==='e'){if(typeof v==='number'&&EASES[v-1])out[k]=EASES[v-1];else if(EASES.includes(String(v)))out[k]=String(v)}
  else if(ty==='s')out[k]=(v===1||v==='1'||v==='Ring')?'Ring':'Circle';
  else if(ty==='c'){if(Array.isArray(v))out[k]=v.map(a=>Array.isArray(a)?[+a[0]||0,+a[1]||0,+a[2]||0,+a[3]||0]:[+a.time||0,+a.value||0,+a.inSlope||0,+a.outSlope||0]).sort((a,b)=>a[0]-b[0])}
  else out[k]=String(v);
 }
 return{cfg:out,ignored};
}
function parseImport(text,fallbackName){
 const data=JSON.parse(text),list=Array.isArray(data)?data:[data],res=[];
 list.forEach((item,i)=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('Expected an object with config values.');
  let src=item.config;
  if(!src||typeof src!=='object'){src={...item};delete src.format;delete src.version;delete src.name}
  res.push({name:String(item.name||(list.length>1?`${fallbackName} ${i+1}`:fallbackName)),...norm(src)})});
 return res;
}
const dlg=document.getElementById('dlg'),dta=document.getElementById('dta'),dm=document.getElementById('dm'),dfile=document.getElementById('df');
let mode='export';
function openDlg(m){mode=m;dm.textContent='';dm.classList.remove('err');const ex=m==='export';
 document.getElementById('dt').textContent=ex?'Export settings':'Import settings';
 document.getElementById('dn').textContent=ex?'The current settings as JSON, with Unity field names. Object references (anchors, animators, particle systems) are scene objects and are left out.':'Paste JSON exported from here, or choose a .json file. Missing fields use the RewardFlyConfig code defaults; a list imports several presets. Imported presets are kept in this browser.';
 dta.readOnly=ex;dta.value=ex?JSON.stringify(toJSON(),null,2):'';dfile.value='';
 dfile.classList.toggle('hide',ex);document.getElementById('dcp').classList.toggle('hide',!ex);document.getElementById('ddl').classList.toggle('hide',!ex);document.getElementById('dgo').classList.toggle('hide',ex);
 dlg.showModal();if(!ex)dta.focus()}
document.getElementById('exp').addEventListener('click',()=>openDlg('export'));
document.getElementById('imp').addEventListener('click',()=>openDlg('import'));
document.getElementById('dx').addEventListener('click',()=>dlg.close());
document.getElementById('dcp').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(dta.value);dm.textContent='Copied to the clipboard.'}catch(e){dta.select();dm.textContent='Copy was blocked: the text is selected, press Ctrl/Cmd+C.'}});
/* in the published viewer, files go through the downloads capability; opened as a plain file, a blob link works */
const inViewer=!!(window.claude&&window.claude.use);let dlApi=null;
if(inViewer){document.getElementById('ddl').disabled=true;window.claude.use('downloads').then(d=>{dlApi=d;document.getElementById('ddl').disabled=!d;document.getElementById('ddl').classList.toggle('gone',!d)}).catch(()=>{})}
document.getElementById('ddl').addEventListener('click',async()=>{const j=toJSON(),fn=(j.name||'reward-fly').replace(/[^\w-]+/g,'_')+'.json';
 try{if(inViewer){if(!dlApi)throw new Error('unavailable');await dlApi.save({filename:fn,data:dta.value});dm.textContent='Saved '+fn+'.';return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([dta.value],{type:'application/json'}));a.download=fn;document.body.append(a);a.click();a.remove();dm.textContent='Download started.'}
 catch(e){dm.textContent=e&&e.code==='declined'?'Not saved.':e&&e.code==='rate_limited'?'A save is already waiting: try again in a moment.':'The file was not saved. Use Copy instead.'}});
let fileName='Imported';
dfile.addEventListener('change',async()=>{const f=dfile.files[0];if(!f)return;fileName=f.name.replace(/\.json$/i,'');dta.value=await f.text();dm.textContent=`Loaded ${f.name}.`;dm.classList.remove('err')});
document.getElementById('dgo').addEventListener('click',()=>{
 try{const res=parseImport(dta.value,fileName);if(!res.length)throw new Error('Nothing to import.');
  let last;for(const r of res){const id='import:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);imported.push({id,label:r.name,group:'Imported',cfg:r.cfg,demo:{},anchors:null});last=id}
  renderPresets();loadPreset(last,true);
  const ign=[...new Set(res.flatMap(r=>r.ignored))];dlg.close();if(ign.length)setTimeout(()=>alertNote('Imported. Ignored unknown fields: '+ign.join(', ')),0)}
 catch(e){dm.textContent='Could not import: '+e.message;dm.classList.add('err')}});
function alertNote(s){const bn=document.getElementById('basenote');bn.textContent=s}

/* ---------- toolbar + stage interaction ---------- */
const sp=document.getElementById('speed');sp.innerHTML=[.1,.25,.5,1,2].map(v=>`<button type="button" data-v="${v}" aria-pressed="false">${v}×</button>`).join('');
sp.addEventListener('click',e=>{const v=e.target.dataset.v;if(!v)return;D.speed=+v;fill();save()});
for(const k of ['auto','moveTarget','hasDest','hasDeath','spots','trails','desc'])document.getElementById('d-'+k).addEventListener('change',e=>{D[k]=e.target.checked;if(k==='desc')document.body.classList.toggle('nodesc',!D.desc);save();if(k==='moveTarget'||k==='hasDest'||k==='hasDeath')replaySoon()});
document.getElementById('play').addEventListener('click',()=>{paused=false;document.getElementById('pause').textContent='Pause';play()});
document.getElementById('pause').addEventListener('click',e=>{paused=!paused;e.currentTarget.textContent=paused?'Resume':'Pause'});
document.getElementById('fit').addEventListener('click',()=>{fit();save()});
let drag=null;
const toW=e=>{const b=cv.getBoundingClientRect();return{x:cam.x+(e.clientX-b.left-W/2)/K,y:cam.y-(e.clientY-b.top-H/2)/K}};
const hit=w=>{let best=null,bd=(22/K)**2;for(const n of ['spawn','cloud','target']){const a=n==='target'?tgt():A[n],d=(a.x-w.x)**2+(a.y-w.y)**2;if(d<bd){bd=d;best=n}}return best};
cv.addEventListener('pointerdown',e=>{const w=toW(e),n=hit(w);drag=n?{n,ox:A[n].x-w.x,oy:A[n].y-w.y}:{pan:true,cx:cam.x,cy:cam.y,sx:e.clientX,sy:e.clientY};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drag&&drag.pan){cam.x=drag.cx-(e.clientX-drag.sx)/K;cam.y=drag.cy+(e.clientY-drag.sy)/K;return}const w=toW(e);if(drag){A[drag.n].x=w.x+drag.ox;A[drag.n].y=w.y+drag.oy;return}cv.style.cursor=hit(w)?'grab':'default'});
cv.addEventListener('pointerup',()=>{if(drag&&!drag.pan)replaySoon();drag=null;save()});
cv.addEventListener('wheel',e=>{e.preventDefault();cam.h=Math.min(80,Math.max(3,cam.h*Math.exp(e.deltaY*.0012)));save()},{passive:false});

/* ---------- boot ---------- */
for(const p of PRESETS)if(p.src){p.cfg=norm(p.src).cfg;delete p.src}
renderPresets();
let st=null;try{st=JSON.parse(localStorage.getItem('rewardFlyTuner.v2')||'null')}catch(e){}
if(st&&st.cfg){imported=Array.isArray(st.imported)?st.imported:[];renderPresets();baseId=findPreset(st.baseId)?st.baseId:PRESETS[0].id;base=clone(findPreset(baseId).cfg);cfg={...clone(DEF),...st.cfg};D={...D,...st.D};A={...A,...st.A};resize();fit();fill();play()}
else{resize();loadPreset(PRESETS[0].id)}
let last=performance.now(),fr=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000)*D.speed;last=now;if(!paused)step(dt);draw();if(++fr%5===0)drawTL();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
}
