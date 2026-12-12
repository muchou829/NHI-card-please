// 惡搞版的接招記憶。每位訪客一份，沒有自己的計時器或正式發藥資料。
(function (global) {
  'use strict';

  const scenes = {
    phone: {
      cues: ['聊天室開始刷「再一次」', '直播主把麥克風遞給你'],
      end: '聊天室全在點你的台，直播主氣到關台！',
      again: '我剛才有存檔喔！你敢不敢再講一次？',
      echo: '藥師，我剛才在聊天室有送愛心，你有看到嗎？'
    },
    family: {
      cues: ['後面整排湊過來聽電話', '阿明在電話那頭喊安可'],
      arrived: ['阿明放下拳頭，開始打拍子', '阿明轉身跟大家一起喊'],
      end: '阿明倒戈了！他要排隊拿你的簽名！',
      again: '阿明說你再來一次，他要錄給阿嬤看。',
      echo: '剛才那個阿明叫我幫他排，他說要看第二場。'
    },
    security: {
      cues: ['保全的嘴角失守了', '保全把哨子當麥克風'],
      end: '保全笑到吹不出聲，跑去隔壁講給同事聽！',
      again: '保全怎麼還沒走遠就笑出聲啦！',
      echo: '樓下保全叫我上來，說這一窗有現場表演。'
    }
  };
  const openings = {
    cooperative: '我只是來領藥的，怎麼還有開場白？',
    stubborn: '等一下，我先把剛才那句背起來，回家要用。',
    karen: '你有種再講一次！後面那排，幫我作證！'
  };
  const propLines = {
    paper: '這張紙條誰寫的？「後面十個都挺藥師」？！',
    eraser: '我才剛寫好投訴單，你就把字擦掉了！',
    box: '空盒子裡怎麼還有一張「謝謝惠顧」！',
    cap: '筆蓋還我！我還沒簽完投訴單啦！'
  };
  const cueNames = { taunt: '帶頭喊', slam: '打拍子', threat: '叫支援' };
  const actNames = { taunt: '開嘴砲', slam: '拍桌', threat: '再鬧叫保全' };
  const encore = { taunt: 'phone', slam: 'family', threat: 'security' };

  function fresh() {
    return { last: '', streak: 0, actions: 0, beat: 0, round: 0, lastEvent: '', finish: '',
      cue: '', caption: '', wins: 0, mix: false };
  }

  function opened(s, kind) {
    s.round++;
    s.beat = 0;
    s.mix = false;
    s.cue = kind === 'phone' ? 'taunt' : kind === 'family' ? 'slam' : 'threat';
    s.caption = ['觀眾入席', '全場等你接招', '加開一場'][Math.min(s.round - 1, 2)];
  }

  function closed(s, kind, how) {
    s.lastEvent = kind;
    s.finish = how;
    s.beat = 0;
    s.mix = false;
    s.cue = how === 'act' ? 'taunt' : 'slam';
    s.caption = how === 'act' ? '鏡頭關了，換你開嗆' : '後面那排還想看';
  }

  // 舊事件交給反制收掉時，這一招只結算一次，不再計入下一場。
  function play(s, act, { live, persona, threshold, prop }) {
    const prev = s.last;
    const changed = !!prev && prev !== act;
    const followed = s.cue === act;
    s.streak = changed ? 1 : s.streak + 1;
    s.last = act;
    s.actions++;
    const result = { line: propLines[prop] || '', award: false, next: '' };
    if (live) {
      const scene = scenes[live.kind];
      const cues = live.stage === 'arrived' ? scene.arrived : scene.cues;
      // 接到上一拍的換招能提早收尾，單押同一招也能玩完整場。
      s.mix ||= changed;
      s.beat += followed && changed && s.beat ? 2 : 1;
      if (s.beat >= threshold) {
        result.award = true;
        result.line = scene.end;
      } else {
        s.caption = cues[Math.min(s.beat - 1, cues.length - 1)];
        s.cue = act === 'slam' ? 'taunt' : 'slam';
        if (!result.line) result.line = s.caption + '！';
      }
      return result;
    }
    s.beat++;
    const comeback = s.lastEvent && s.beat === 1;
    if (comeback) {
      s.caption = s.finish === 'act' ? '下播才嗆，被抓包！' : '安可聲又來了';
      result.line = s.finish === 'act' && act === 'taunt'
        ? '啊你剛剛對鏡頭那個笑容咧？！後面那位，借我手機！'
        : scenes[s.lastEvent].again;
    } else if (s.beat === 1) {
      s.caption = act === 'slam' ? '桌上的零錢跳了一下' : '後面的人探出頭來';
      if (act === 'taunt') result.line = openings[persona];
    } else if (prev === 'taunt' && act === 'slam') {
      s.caption = '一拍，皮夾彈開！';
      result.drop = true;
      result.line = '欸！我的皮夾！你們幹嘛跟著拍啦！';
    } else if (prev === 'slam' && act === 'taunt') {
      s.caption = '全場幫你接下半句';
      result.line = '誰教你們一起喊的？！連最後一排都會！';
      result.chant = true;
    } else if (act === 'taunt') {
      s.caption = '病人開始翻包包';
      result.line = '你等我一下！我手機咧？剛剛還在這裡啊！';
    } else {
      s.caption = changed ? '全場換拍！' : '整排跟上節奏';
    }
    s.cue = act === 'slam' ? 'taunt' : 'slam';
    if (s.lastEvent && s.beat >= threshold) {
      const preferred = encore[act] || (s.mix ? 'phone' : 'family');
      result.next = preferred === s.lastEvent
        ? { phone: 'family', family: 'security', security: 'phone' }[preferred] : preferred;
    }
    s.mix ||= changed;
    return result;
  }

  global.PharmacyStory = { fresh, opened, closed, play, scenes, cueNames, actNames };
})(window);
