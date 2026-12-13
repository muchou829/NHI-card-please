// 惡搞版的接招記憶。每位訪客一份，沒有自己的計時器或正式發藥資料。
(function (global) {
  'use strict';

  const scenes = {
    phone: {
      cues: ['聊天室開始刷「再一次」', '直播主把麥克風遞給你'],
      end: '聊天室全在點你的台，直播主氣到關台！',
      echoes: {
        interrupt: '怎麼突然斷訊？我只好從聊天室跑來現場看了。',
        act: '我在聊天室看你笑得那麼親切，怎麼一關鏡頭就變臉了？'
      },
      echo: '藥師，我剛才在聊天室有送愛心，你有看到嗎？'
    },
    family: {
      cues: ['後面整排湊過來聽電話', '阿明在電話那頭喊安可'],
      arrived: ['阿明放下拳頭，湊到前排看戲', '阿明轉身跟大家一起喊'],
      end: '阿明倒戈了！他要排隊拿你的簽名！',
      dialEnd: '阿明在電話那頭喊到燒聲，說下回再來，自己掛了！',
      echoes: {
        interrupt: '剛剛那支手機飛過來，我差點順手幫忙接了。',
        defeat: '剛才飛出去那個阿明，進來的時候也這麼快嗎？',
        bribe: '剛才保全架走阿明，怎麼還順手把錢塞進口袋？',
        dialing: '你們擴音開好大，連阿明掛電話那聲嘟我都聽到了。'
      },
      echo: '剛才那個阿明叫我幫他排，他說要看第二場。'
    },
    security: {
      cues: ['保全的嘴角失守了', '保全把哨子當麥克風'],
      end: '保全笑到吹不出聲，跑去隔壁講給同事聽！',
      echoes: {
        bribe: '保全剛收完錢就叫我排好，這裡排隊也要付費嗎？',
        timeout: '保全才剛巡到隔壁，我現在靠近窗口安全嗎？'
      },
      echo: '樓下保全叫我上來，說這一窗有現場表演。'
    }
  };
  const cueNames = { taunt: '帶頭喊', slam: '拍桌', threat: '叫支援' };
  const actNames = { taunt: '開嘴砲', slam: '拍桌', threat: '再鬧叫保全' };
  const encore = { taunt: 'phone', slam: 'family', threat: 'security' };

  // 角色只提供台詞；抽屬性、踩地雷和事件選擇由呼叫端處理。
  // 詞池保持同一個參照，讓外部的洗牌袋能沿用各池的抽詞記憶。
  const characterOpenings = {
    rush: {
      cooperative: ['我還要趕車，麻煩你，有什麼要確認的就問！', '車快來了，該怎麼配合你說，我動作快一點。'],
      stubborn: ['我在趕車，先處理我的啦，其他等我回來再說。', '車不等人，你就照上次那樣，別再慢慢問了。'],
      karen: ['我要趕車耶！誤點算司機的，沒領到算你的！', '我車票都買了，你這窗口還沒開快速通關喔？']
    },
    pride: {
      cooperative: ['後面很多人在看，有什麼事小聲跟我說就好。', '我平常都很熟啦，你幫我看一下，給我留點面子。'],
      stubborn: ['我剛跟後面說我很會領藥，別讓我當場丟臉啦。', '這裡誰不認識我？你一直問，我面子往哪放？'],
      karen: ['大家都在看耶，你要讓我在這裡下不了台？', '我在這排很有頭有臉，你講話給我客氣一點！']
    },
    rules: {
      cooperative: ['規矩我有看，不清楚的地方麻煩你講一下。', '輪到我就照規矩慢慢核對，我會配合。'],
      stubborn: ['我照上次的規矩來的，你不能今天換一套吧？', '規定寫什麼就照什麼，別臨時又多一條。'],
      karen: ['你說照規定？拿出來，我要逐字對！', '規矩我最懂，你先證明你這一窗也有照做！']
    }
  };
  const characterExchanges = {
    rush: {
      taunt: [
        ['這麼會趕，要不要幫公車加個渦輪？', '我趕的是車，不是來參加你的脫口秀！'],
        ['你這速度，車班表都要讓你改了。', '你少講兩句，我搞不好還趕得上！']
      ],
      slam: [
        ['砰！你趕車也不用把整個窗口當終點線！', '拍桌又不會讓公車多等兩分鐘！'],
        ['砰！你趕的是車，我手上還有工作啦！', '拍桌能變快嗎？我真的快趕不上車了！']
      ],
      threat: [
        ['再催就叫保全陪你跑百米。', '保全有接駁車嗎？沒有就別攔我趕車！'],
        ['再催我就請保全幫你排護送專線。', '要叫保全就快一點，我那班車真的快走了！']
      ]
    },
    pride: {
      taunt: [
        ['你這面子太大，讀卡機放不下。', '後面都在笑了，你給我留一點會怎樣！'],
        ['你很有頭有臉，後排現在都認識你了。', '小聲一點，我剛跟後面說我是熟客！']
      ],
      slam: [
        ['砰！你要的排場，音效先上。', '拍桌叫整排看我，這叫給我難看吧！'],
        ['砰！大人物出場，自備掌聲。', '你拍桌完大家都轉頭，我臉往哪擺！']
      ],
      threat: [
        ['要不要叫保全幫你開路，順便鋪紅毯？', '保全一來整排都看我，我還要不要面子！'],
        ['這麼有面子，要不要我請保全來認識一下？', '保全又不是粉絲，你不要亂辦見面會！']
      ]
    },
    rules: {
      taunt: [
        ['規定背得熟，要不要幫窗口配個旁白？', '你嘴砲這條有寫進作業規範嗎？'],
        ['你先講完規矩，我去印一本逐字稿。', '好啊，你剛才那句也印進去，別漏字！']
      ],
      slam: [
        ['砰！本窗口用桌子蓋已讀章。', '哪條規定說可以拍桌？條號報出來！'],
        ['砰！規定宣讀完畢，桌子代為鼓掌。', '你拍桌算口頭通知還是正式公告？這有照規定嗎？']
      ],
      threat: [
        ['這條你有疑義，我請保全來會簽。', '保全有權解釋領藥規定嗎？請列職掌！'],
        ['再爭下去就請保全來，幫你的規矩加個見證人。', '保全來可以，先照規定登記到場時間！']
      ]
    }
  };
  const characterRepeats = {
    rush: {
      taunt: [
        ['你要趕車，我這句也跟著趕場。', '又嗆我！你去跟司機講，看他等不等我！'],
        ['這句很省時吧，剛才講過了。', '你一直重播，我的車可不會開回來接我！']
      ],
      slam: [
        ['砰！還在趕？我手也沒停過啊！', '又拍桌！我時間快沒了，你手拿去忙正事啦！'],
        ['砰！你急，我這邊也急啦！', '還拍桌？我是在趕車，不是來比誰聲音大！']
      ],
      threat: [
        ['我剛才說了，再催就叫保全。', '你又拿保全嚇我！我只是趕車，又沒搶車！'],
        ['要不要我再講清楚？我真的會叫保全。', '保全保全，你一直講保全，我的車都要跑了！']
      ]
    },
    pride: {
      taunt: [
        ['怕後排沒聽清楚，我再替你宣傳一下。', '還講！我的面子不是讓你無限續杯的！'],
        ['這句反應不錯，我就繼續用了。', '同一個笑話一直講，你看後面都在看我！']
      ],
      slam: [
        ['砰！你要排場，我這隻手還撐得住。', '你又拍桌！整排都在看，我臉往哪放！'],
        ['砰！大人物還沒走，音效不能斷。', '桌子一直拍，我的面子是有多耐摔？']
      ],
      threat: [
        ['這麼重視排場，那我還是請保全好了。', '你又要叫保全！非得讓整排看我被盯上？'],
        ['我說要找保全，可沒有在開玩笑。', '保全還沒來你就一直喊，我的臉先被你丟光！']
      ]
    },
    rules: {
      taunt: [
        ['同一條規定，我再附一段嘴砲說明。', '一直重複也不會變成規定，你省點口水！'],
        ['這句沒有期限，今天還能繼續用。', '剛剛就講過了！規矩沒變，你的笑話也沒變！']
      ],
      slam: [
        ['砰！公告還有效，我幫你複習。', '又拍桌？規定我有在聽，桌子沒有耳朵啦！'],
        ['砰！講規矩我奉陪，桌子先陪我。', '你桌子還要拍多久？這算哪一條程序！']
      ],
      threat: [
        ['再講不通，我還是會找保全來見證。', '又拿保全當規定！保全也不能替你加條文！'],
        ['我說的保全，要不要幫你寫進紀錄？', '你一直提保全，就照規定先說清楚要處理什麼！']
      ]
    }
  };
  const characterEscalations = {
    rush: {
      family: ['阿明！快來幫我講，我趕車，你嘴巴比較快！', '阿明！趕快過來，我要趕車，這裡越講越久！'],
      phone: ['直播的各位！見證一下，我的公車跟這個窗口誰先走！', '直播的各位！幫我算時間，我趕車趕到這裡卡關！'],
      security: ['保全你都在這了，幫忙開條路！我趕車，不是來排跨年！', '保全你人在現場，幫我講一下！車不會等我把話講完！']
    },
    pride: {
      family: ['阿明！來幫我撐場面，這麼多人看著，我不能漏氣！', '阿明！快來替我講句話，整排都在看，幫我留點面子！'],
      phone: ['直播的各位！幫我評評理，順便按愛心，給我留點面子！', '直播的各位！鏡頭靠我這邊，我也是要面子的人！'],
      security: ['保全你在場正好！幫我說句話，後面整排都在看我！', '保全你就站這裡，總能替我留點面子吧！']
    },
    rules: {
      family: ['阿明！帶筆來，這窗口講的規矩我要逐條記！', '阿明！來幫我看規定，多一雙眼睛少漏一條！'],
      phone: ['直播的各位！幫我錄清楚，等一下我們逐條核對規定！', '直播的各位！規定攤開一起看，有問題幫我截圖！'],
      security: ['保全你既然在場，就當見證人！規矩不能說改就改！', '保全你人在現場，幫我核對流程，誰都照規矩來！']
    }
  };
  const characterWarnings = {
    taunt: '再嗆一句我就翻臉！',
    slam: '再拍一次我就翻臉！',
    threat: '再喊保全我就翻臉！'
  };

  function characterMotive(profile, bank) {
    return bank[profile && profile.motive] || bank.rules;
  }

  function characterPick(pool, pick) {
    return typeof pick === 'function' ? pick(pool) : pool[0];
  }

  const character = {
    opening(profile, persona, pick) {
      const pool = characterMotive(profile, characterOpenings);
      return characterPick(pool[persona] || pool.cooperative, pick);
    },
    exchange(profile, act, repeated, pick) {
      const pool = characterMotive(profile, repeated ? characterRepeats : characterExchanges)[act];
      // 不接管武器、特殊反制或其他事件台詞。
      return pool ? characterPick(pool, pick).slice() : null;
    },
    escalation(profile, kind, pick) {
      const pool = characterMotive(profile, characterEscalations)[kind];
      return pool ? characterPick(pool, pick) : '';
    },
    warning(profile) {
      return characterWarnings[profile && profile.trigger] || '';
    }
  };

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

  function closed(s, kind, how, stage) {
    s.lastEvent = kind;
    s.finish = how;
    s.beat = 0;
    s.mix = false;
    s.cue = how === 'act' ? 'taunt' : 'slam';
    s.caption = how === 'act' ? '鏡頭關了，換你開嗆' : '後面那排還想看';
    const scene = scenes[kind];
    const byPhone = kind === 'family' && stage === 'dialing' && how === 'crowd';
    const ending = byPhone ? 'dialing' : how;
    return { key: kind + '_' + ending, line: scene.echoes[ending] || scene.echo };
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
        result.line = live.stage === 'dialing' ? scene.dialEnd : scene.end;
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

  global.PharmacyStory = { fresh, opened, closed, play, scenes, cueNames, actNames, character };
})(window);
