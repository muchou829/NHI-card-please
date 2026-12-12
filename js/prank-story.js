// 惡搞版的接招記憶。每位訪客一份，沒有自己的計時器或正式發藥資料。
(function (global) {
  'use strict';

  const scenes = {
    phone: {
      cues: ['聊天室開始刷「再一次」', '直播主把麥克風遞給你'],
      end: '聊天室全在點你的台，直播主氣到關台！',
      echo: '藥師，我剛才在聊天室有送愛心，你有看到嗎？'
    },
    family: {
      cues: ['後面整排湊過來聽電話', '阿明在電話那頭喊安可'],
      arrived: ['阿明放下拳頭，湊到前排看戲', '阿明轉身跟大家一起喊'],
      end: '阿明倒戈了！他要排隊拿你的簽名！',
      echo: '剛才那個阿明叫我幫他排，他說要看第二場。'
    },
    security: {
      cues: ['保全的嘴角失守了', '保全把哨子當麥克風'],
      end: '保全笑到吹不出聲，跑去隔壁講給同事聽！',
      echo: '樓下保全叫我上來，說這一窗有現場表演。'
    }
  };
  const cueNames = { taunt: '帶頭喊', slam: '拍桌', threat: '叫支援' };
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
  function play(s, act, { live, threshold }) {
    const prev = s.last;
    const changed = !!prev && prev !== act;
    const followed = s.cue === act;
    s.streak = changed ? 1 : s.streak + 1;
    s.last = act;
    s.actions++;
    const result = { line: '', award: false, next: '' };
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
      }
      return result;
    }
    s.beat++;
    const comeback = s.lastEvent && s.beat === 1;
    if (comeback) {
      s.caption = s.finish === 'act' && act === 'taunt' ? '下播才嗆，被抓包！' : '安可聲又來了';
    } else if (s.beat === 1) {
      s.caption = act === 'slam' ? '整排被拍桌聲嚇了一跳' : '後面的人探出頭來';
    } else if (prev === 'taunt' && act === 'slam') {
      s.caption = '拍桌聲一路傳到隊尾';
      result.drop = true;
    } else if (prev === 'slam' && act === 'taunt') {
      s.caption = '全場幫你接下半句';
      result.chant = true;
    } else if (act === 'taunt') {
      s.caption = '後排開始學你講話';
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
