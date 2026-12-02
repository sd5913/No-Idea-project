# Forest Echoes · Jungle Level Design

[English](#english) · [中文](#中文)

## English

Version 0.2 · Browser prototype

Jungle comes before Ice and Volcano. The village sends the player to the sanctuary. In the forest, the player follows ancient waterways, learns to repair paths with magic and opens the gate to the snowy mountain. The rooms have no enemies, health, countdown or combat.

Open the [Jungle prototype](index.html) in a desktop browser. The archive restores the entry page. [Prototype script](jungle.js)

### Map and controls

Ten rooms form a continuous side-scrolling map. Each room is 680 world pixels wide, for a total of 6,800, with a 960-pixel viewport. The camera follows the character. Ground and streambeds form the lower tier, earth and stone platforms the middle tier, and tree roots and stone ledges the upper tier. Platforms, vine bridges and steam change which routes are reachable. Each room entrance is a checkpoint.

Move with A / D or the arrow keys, jump with Space and cast with E at nearby mechanisms on the same tier. Select 1 Fire, 2 Water, 3 Earth or 4 Grass. All four elements remain available and casting spends no resource. Touch controls offer movement, jump and cast. H opens the current hint, and R retries the current room. Starting over clears all progress.

### Elements and materials

| Combination | Effect | Example existing materials |
| --- | --- | --- |
| Water + Fire or heat | Water evaporates, and the rising steam lifts the player | Cast Water on a hot stone or Fire on a shallow water tray |
| Water + Grass | A living plant grows along a support into a vine bridge | Cast Grass on a wet seedbed or Water on a living vine |
| Fire + Grass | Burns marked dry vines and removes the barrier | Dry vines or branches covering a spring |
| Fire + Earth | Bakes loose earth into a solid stone platform | Cast Fire on loose earth or fill a mould first |
| Earth + empty soil slot | Fills the slot to make a low step | An empty slot below a break in the roots |

A map can supply one part of a reaction. Target signs identify the material present, and the player supplies its counterpart. Fire burns only designated dry vines, so it cannot accidentally destroy a grown bridge on the main route. Steam, stone platforms and vine bridges are environmental effects.

### Ten rooms

| Room | Setting and materials | Reaction sequence and route change | Visual cues |
| --- | --- | --- | --- |
| 01 Bramble Path | Flat forest edge and dry vines | Fire → clears the vines' collision | Branches block the path. The Fire and cast keys appear nearby |
| 02 Seedbed After the Rain | Wet seedbed by a stream | Grass → existing rainwater helps grow a bridge over the stream | The seedbed sign shows moisture |
| 03 Broken Root Slope | Gap in the roots and empty soil slot | Earth → build two steps and jump to the upper roots | The slot is at the base of the slope. Bright tops mark standable steps |
| 04 Ancient Tree Hot Spring | Hot stone on the bank | Water → ride steam onto the upper stone platform | The hot stone marker and up arrows point to the landing |
| 05 Cliff Trellis | Empty planter and broken bridge | Grass plants a sprout → Water feeds it → cross the vine bridge | The target sign changes from an empty planter to a sprout |
| 06 Mason's Terrace | Two step moulds | Earth fills the moulds → Fire solidifies them → jump up the stone steps | The target sign changes from an empty mould to loose earth |
| 07 Creek Behind the Vines | Dry vines hide a living vine | Fire clears the dry vines → Water feeds the live vine → cross the creek | The living vine's target sign appears after burning |
| 08 Flooded Grotto | Loose earth on the bank and a shallow upper tray | Fire bakes the earth → jump onto stone → Fire evaporates the tray → ride the steam | The tray sign is above. Find steady footing before casting |
| 09 High-Branch Crossing | Mould and high living vine | Earth fills the mould → Fire bakes it → jump onto stone → Water grows a high vine bridge | The stone platform borders the vine and aligns with the bridge |
| 10 Ancient Tree Gate | Dry vines, spring pool and high living vine | Fire clears the vines → Fire heats the spring → reach the waterway → Water grows the vine to connect the path → walk to the gate | Exposed spring, rising steam and the bridge to the exit appear in order |

The first four rooms teach a single action or reaction at a time. Rooms 5 and 6 require consecutive casts at the same mechanism. Rooms 7 to 10 reuse those rules with spatial judgement or chains of mechanisms.

### Hints and recovery

- The HUD shows the room number, objective, current mechanism and overall progress.
- In-scene targets show the material name and a highlight. Stand near a target on the same tier to see the element number and E. An unsuccessful cast displays a reaction clue for the material.
- Platform tops are highlighted. Steam uses moving particles and up arrows. When a reaction completes, show feedback and a rightward cue.
- Falling sends the player back to the room entrance and keeps reactions. Retrying clears dynamic terrain in the current room and preserves completed segments.
- Finish by physically reaching the mountain gate. Close the completion dialog to inspect the exit, or start over.

### Playtest acceptance

For the first playtest, record each room's first-cast accuracy, hint use, falls and time spent stuck. Focus on consecutive jumps in 03 and 06, steam ascent and exit timing in 04, 08 and 10, and high casts in 09. If players still cannot find the route after a correct cast, adjust landing spots or signs first.

## 中文

**林间回响 · 丛林世界关卡设计**

版本 0.2 · 浏览器原型

丛林位于冰雪与火山之前。玩家受村庄委托前往圣地，在森林中沿古老的水道前进，学会用魔法修复路径，最终打开冰雪山道的山门。关卡没有敌人、生命值、倒计时或战斗。

在桌面浏览器中打开 [丛林原型](index.html)。归档补齐了入口页面，玩法由同目录的 [jungle.js](jungle.js) 运行。

### 地图与操作

十个小关串成一张连续横向地图，每段宽 680 个世界像素，整图长 6,800，视窗宽 960。镜头跟随角色向前滚动。地表与溪沟构成低层，土台和石台构成中层，树根与石檐构成高层。缺口中的平台、藤桥和蒸汽都会改变实际可达路线。每关入口是检查点。

A / D 或方向键移动，空格跳跃，E 对同层附近的机关施法。1 火、2 水、3 土、4 草。四种元素始终可用，施法无消耗。触屏提供移动、跳跃和施法按钮。H 查看当前机关线索，R 重试当前小关。从头开始会清掉全部进度。

### 元素与材料

| 组合 | 关卡效果 | 已有材料示例 |
| --- | --- | --- |
| 水 + 火或热源 | 水蒸发，持续上升的蒸汽托起角色 | 对热石施水，或对浅水盘施火 |
| 水 + 草 | 活植物沿支架延伸成藤桥 | 对湿种槽施草，或给活藤浇水 |
| 火 + 草 | 烧毁标记的枯藤，移除阻挡 | 枯藤、覆盖泉池的干枝 |
| 火 + 土 | 松土烧结为坚固的石台 | 对现成松土施火，或先为模具填土 |
| 土 + 空土槽 | 在指定槽位填土，形成矮台阶 | 树根断层处的空土槽 |

地图可以预置反应的一方。目标牌标明材料本身，玩家只需补上缺少的一方。火只会烧掉指定的枯藤，已长成的主路藤桥不会被误毁。反应产生的蒸汽、石台和藤桥都是环境效果。

### 十个小关

| 关 | 场景与地图材料 | 顺序与路线变化 | 场景线索 |
| --- | --- | --- | --- |
| 01 荆棘小径 | 林缘平地、枯藤 | 火 → 枯藤失去阻挡碰撞 | 枯枝在路中央，靠近显示火键与施法键 |
| 02 雨后的种槽 | 溪边湿种槽 | 草 → 借现有雨水长出横跨溪沟的桥 | 种槽标明已有水分 |
| 03 断根斜坡 | 根系缺口、空土槽 | 土 → 出现两级台阶，跳到上层树根 | 凹槽在坡脚，台阶的亮色顶边表示能站立 |
| 04 古树热泉 | 岸边热石 | 水 → 蒸汽托起角色，到达上层石台 | 热石标记和上升箭头指向落脚点 |
| 05 悬崖花架 | 空花槽、断桥 | 草种藤芽 → 水浇灌 → 走过藤桥 | 目标牌从空花槽变为藤芽 |
| 06 石匠遗台 | 两级踏板模具 | 土填模 → 火烧结 → 跳上石阶 | 目标牌从空模具变为松土 |
| 07 藤后溪口 | 枯藤挡住已有活藤 | 火清理枯藤 → 水浇活藤 → 横过溪口 | 火反应后才露出活藤目标牌 |
| 08 积水石窟 | 岸边松土、上层浅水盘 | 火烧结松土 → 跳上石台 → 火蒸发浅水 → 乘气流登高 | 水盘牌在高处，要求站稳后施法 |
| 09 高枝渡口 | 模具、高处活藤 | 土填模 → 火烧结 → 跳上石台 → 水长出高位藤桥 | 石台与高处活藤紧邻，桥与石台齐高 |
| 10 古树山门 | 枯藤、泉池、上层活藤 | 火清枯藤 → 火加热泉池 → 登上水道 → 水长出活藤并连通水路 → 走到山门 | 揭开泉池、气流向上、藤桥连向出口依次可见 |

前四关每次只教一个操作或反应。第 5～6 关在同一机关连续施法。第 7～10 关加入空间判断或串联多个机关，重复使用玩家已学过的规则。

### 提示与恢复

- HUD 持续显示小关编号、目标、当前机关和全程进度。
- 场景内目标有材料名与高亮标记。靠近同层目标并站稳时，标牌显示元素数字键与 E。错误施法会给出当前材料的反应线索。
- 平台顶面高亮，蒸汽用移动粒子和向上箭头表示。完成反应后显示动作反馈与向右指引。
- 掉落返回当前小关入口并保留反应状态。重试本关清除本关的动态地形，不影响已完成的段落。
- 最终完成要求角色实际走到山门。完成对话可以关闭查看出口，或重新开始。

### 试玩验收

首轮试玩记录每关首次施法选对元素的比例、提示使用次数、掉落位置和卡住时间。优先观察 03、06 的连续跳跃，04、08、10 的蒸汽上升和离开时机，以及 09 的高位施法。若玩家在正确施法后仍找不到路径，优先调整落脚点或场景标牌。
