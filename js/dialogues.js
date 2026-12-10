/**
 * Dialogue Loader & Offline Mirror of dialogues.json
 * Automatically attempts to fetch ./dialogues.json when served over HTTP so edits to dialogues.json
 * take effect immediately, while providing an identical offline fallback for file:// standalone play.
 */
(function (global) {
  'use strict';

  const FALLBACK_DIALOGUES = {
    openings: {
      general: [
        '「藥師你好，我要領藥，文件放在櫃台上了。」',
        '「不好意思，請問這裡領藥嗎？處方箋跟健保卡給您。」',
        '「藥師麻煩一下，我剛批完價過來拿藥。」',
        '「你好，這是我今天的藥單，再麻煩您了。」'
      ],
      continuous_refill: [
        '「藥師你好，我來領慢性病連續處方箋的藥，東西放在櫃台上了。」',
        '「這個月又來拿慢箋的藥了，麻煩藥師幫我看一下。」',
        '「你好，我是領第二次／第三次慢箋的，單子都在桌上。」',
        '「藥師早安，慢性病處方箋已經去報到抽號了，給您。」'
      ],
      early_uncalled: [
        '「藥師你好，我剛拿到單子就先過來排了，請問我的藥好了嗎？」',
        '「不好意思，我趕時間，可以先幫我看一下我的藥包好了沒嗎？」',
        '「藥師你好，我來拿藥，處方箋跟東西都放櫃台上了。」'
      ],
      missing_rx_tricky: [
        '「藥師你好，我領慢箋的藥，號碼單放櫃台上了喔！」',
        '「你好，我已經先去櫃檯過卡拿到今天的領藥號了，給您這張單子。」',
        '「藥師麻煩拿藥，今天的領藥號碼在這張收據／號碼牌上。」'
      ],
      multi_rx: [
        '「藥師你好，我今天一次看比較多科，有好幾張處方箋一起領喔。」',
        '「不好意思，我順便幫家裡一起領藥，東西全部放在櫃台上了。」',
        '「藥師麻煩您，這幾張單子都要領藥，辛苦了！」',
        '「你好，今天有一般藥也有慢箋，我全部攤在這裡給您看。」'
      ],
      stacked_rx_silent: [
        '「藥師你好，我要領藥，處方箋我都幫你疊得整整齊齊的囉。」',
        '「你好，單子我折得很整齊放桌上了，麻煩您幫我拿藥。」'
      ]
    },
    interactions: [
      {
        id: 'ask_nhi',
        scenario: '提醒領藥人出示健保卡',
        pharmacist_lines: [
          '「不好意思，麻煩請出示病人的健保卡。」',
          '「領藥需要核對健保卡喔，請將健保卡交給我。」'
        ],
        success_responses: [
          '「啊不好意思忘了拿！這是健保卡，放在櫃台上了。」',
          '「哎呀我以為剛剛批價完收起來就不用了，馬上給您健保卡！」',
          '「對不起對不起，健保卡還在皮夾裡，這張給您！」'
        ],
        fail_responses: [
          '「蛤？！藥師我健保卡明明就已經放在櫃台上了耶！！你自己看清楚好不好，還叫我再拿一次，我真的很委屈耶！！」',
          '「不是吧藥師！綠色那張健保卡我老早就放桌上給你了啊！！是不是沒看到就亂講啦，害我翻包包翻半天！！」',
          '「欸我剛剛真的有放健保卡啦！！只是可能被其他紙壓住而已，不要兇我好不好，我超委屈的耶！！」'
        ]
      },
      {
        id: 'reject_credit',
        scenario: '提醒領藥人拿錯成信用卡，請更換為健保卡',
        pharmacist_lines: [
          '「您拿出來的是信用卡喔，麻煩幫我換成健保卡。」',
          '「不好意思，這張是信用卡，我們這裡需要看健保卡。」'
        ],
        success_responses: [
          '「哎呀真抱歉，皮夾抽太快拿成信用卡了！這張才是健保卡。」',
          '「哈哈好糗喔，剛刷卡繳費完順手遞錯張，馬上換健保卡給您！」',
          '「拍謝拍謝，眼花拿成提款／信用卡了，這張綠的才是啦！」'
        ],
        fail_responses: [
          '「哪有！！我明明就有把健保卡放桌上啊！！就算旁邊有信用卡那也是我皮夾掉出來的，不要誤會我沒帶健保卡好不好，好委屈喔！！」',
          '「蛤？！你再看清楚一點啦！！這哪是信用卡，這張明明就是健保卡耶！！被冤枉感覺超差的！！」',
          '「藥師你是不是太累看錯了啦！！我真的有給健保卡沒有拿信用卡敷衍你啦，真的很委屈耶！！」'
        ]
      },
      {
        id: 'mismatch_nhi',
        scenario: '提醒領藥人出示的健保卡姓名與處方箋不符',
        pharmacist_lines: [
          '「這張健保卡的姓名資料與處方箋不符，請換正確的證件。」',
          '「不好意思，這張健保卡不是處方箋上的本人，麻煩更換正確健保卡。」'
        ],
        success_responses: [
          '「喔對不起！我拿到家人的健保卡了，這張才是病人的健保卡！」',
          '「哎呀全家健保卡都放同一個夾層，拿錯張了，不好意思馬上換！」',
          '「真的耶！拿到我太太／先生的卡了，這張才是正確的！」'
        ],
        fail_responses: [
          '「怎麼可能不符！！這張健保卡上面寫的明明就是處方箋本人沒錯啊！！藥師你再核對一次好不好，我被質疑到好委屈喔！！」',
          '「蛤？！我有拿錯嗎？明明名字一模一樣啊！！排隊等這麼久還被說拿錯卡，心裡好委屈喔！！」',
          '「沒有不符啦藥師！！你仔細看一下字啦，這張真的是正確的健保卡，不要冤枉我啦！！」'
        ]
      },
      {
        id: 'ask_refill_slip',
        scenario: '連續處方箋第 2、3 次領藥：請領藥人出示本次領藥號碼牌／收據',
        pharmacist_lines: [
          '「您這是連續處方箋第 2、3 次領藥，麻煩出示本次的領藥號碼牌或收據。」',
          '「請問今天報到後的領藥號碼牌或連處收據在哪裡？需要確認本次領藥號喔。」'
        ],
        success_responses: [
          '「啊不好意思忘記拿給您！這張{slipKind}上面有今天的領藥號。」',
          '「喔喔我塞在口袋忘了掏出來，這張{slipKind}給您！」',
          '「拍謝，原來要看今天新印的這張{slipKind}，給您！」'
        ],
        fail_responses: [
          '「不是吧藥師！！我根本就已經放桌上了（或者我這張不用另外拿號碼單）！！自己沒看清楚還一直跟我要，害我好委屈喔！！」',
          '「蛤？！單子我明明早就交出來了啦！！就算夾在文件下面你翻一下就看到了，怎麼可以怪沒給啦！！」',
          '「我這張又不需要再補拿號碼單，藥師不要亂嚇我好不好，等這麼久被誤會真的好委屈喔！！」'
        ]
      },
      {
        id: 'ask_missing_rx',
        scenario: '連續處方箋第 2、3 次領藥：領藥人只給號碼單、沒主動給處方箋',
        pharmacist_lines: [
          '「不好意思，麻煩把您的連續處方箋正本也拿給我喔，我們需要核對跟蓋藥師章。」',
          '「您只給了今天的領藥號碼單，連續處方箋本體也要出示才能調劑蓋章喔！」'
        ],
        success_responses: [
          '「啊哈哈我以為給今天的號碼單就好了！慢箋在這裡，給您蓋章！」',
          '「喔對喔還要蓋章！我收在資料夾裡差點忘了拿出來，給您！」',
          '「不好意思，上次在別家好像沒拿出來…這張連續處方箋給您！」'
        ],
        fail_responses: [
          '「蛤？！處方箋我明明就攤在櫃台上面了啊！！那麼大一張白紙你沒看到嗎？！被說沒給處方箋我真的好委屈耶！！」',
          '「藥師你眼睛還好嗎？！處方箋早就給你放在桌上了啦！！不要冤枉我偷藏處方箋好不好！！」',
          '「我都有乖乖交出來耶！！沒有漏給處方箋啦，排隊排到腳痠還被誤會真的超委屈的！！」'
        ]
      },
      {
        id: 'wrong_window_b',
        scenario: '時段三／四：領藥人拿 B 窗口的號碼排到 A 窗口',
        pharmacist_lines: [
          '「不好意思，您拿的是 B 窗口的領藥號，麻煩改至隔壁 B 窗口領藥喔！」',
          '「這張是 B 窗口的號碼，我們這裡是 A 窗口，請移駕至隔壁 B 窗口。」'
        ],
        success_responses: [
          '「啊不好意思我排錯窗口了！我馬上過去隔壁 B 窗口，謝謝藥師！」',
          '「哎呀看成這邊比較短就排進來了，拍謝我去 B 窗口！」',
          '「喔喔原來分 A 跟 B 窗口，謝謝提醒，我現在過去！」'
        ],
        partial_b_removed_responses: [
          '「喔對對！B 窗口那張我等一下再去隔壁領，先麻煩您幫我發 A 窗口的藥喔！」',
          '「啊那張分到 B 窗口喔，我先收起來，剩下的 A 窗口再麻煩藥師了！」'
        ],
        fail_responses: [
          '「蛤？！藥師你再看清楚一點啦！！我明明就是 A 窗口的號碼（{queueLabel}），我在這邊排隊等這麼久了耶！！你怎麼可以叫我去隔壁 B 窗口重排啦……我真的很委屈耶，拜託你再仔細確認一下好不好！！（氣到不想走）」',
          '「不是吧藥師！！我排超久的耶，上面清清楚楚寫著我是 A 窗口（{queueLabel}）啊！！平白無故被趕去 B 窗口我真的好委屈喔……請你再看一眼我的處方箋跟本次領藥號啦！！」',
          '「欸等等！！我哪有排錯窗口！！今天領藥號就是 {queueLabel} 啊，這就是 A 窗口沒錯吧？！叫一個等這麼久的人重排我真的超委屈的啦！！請藥師幫我看清楚再發藥好嗎！！」'
        ]
      },
      {
        id: 'reconfirm_dob',
        scenario: '領藥人回覆病人生日與電腦不符，藥師請其再次確認',
        pharmacist_lines: [
          '「這個生日跟系統資料不太一樣，可以請您再確認一次病人生日嗎？」',
          '「不好意思，您剛剛說的生日好像不太對，再幫我確認一下病人的出生年月日喔。」'
        ],
        success_responses: [
          '「哎呀對不起我剛唸錯了！正確的病人生日是 {dob}！」',
          '「哈哈拍謝我剛報成我自己的生日了，病人是 {dob} 才對！」',
          '「喔喔我看一下健保卡…對不起記錯年份了，是 {dob}！」'
        ],
        fail_responses: [
          '「蛤？！我剛剛講的 {dob} 明明就完全正確啊！！跟健保卡還有電腦一模一樣吧！！質疑我連生日都記錯我真的超委屈的啦！！」',
          '「哪有不對啦藥師！！我剛唸得清清楚楚就是 {dob} 耶！！你到底有沒有在聽我講話啦，好委屈喔！！」',
          '「沒有講錯啦！！就是 {dob} 沒錯啊！！平白無故被懷疑記錯生日心情超差耶！！」'
        ]
      },
      {
        id: 'not_called',
        scenario: '領藥人號碼尚未到號，請對方稍候',
        pharmacist_lines: [
          '「不好意思，您的領藥號碼尚未到號，麻煩先在候藥區稍候叫號。」',
          '「目前還沒叫到您的號碼喔，請先到旁邊座位稍等燈號跳到再來領藥。」'
        ],
        success_responses: [
          '「不好意思我看錯燈號了！那我先去旁邊等叫號，謝謝藥師！」',
          '「喔喔原來還沒跳到我的號碼，拍謝我先退回去等！」',
          '「好的好的，我以為先排比較快，我等叫號再過來！」'
        ],
        fail_responses: [
          '「蛤？！上面燈號明明已經叫到 {calledMax} 了耶！！我的號碼 {queueLabel} 早就到號了啦！！等這麼久還想把我趕回去重排，我真的超級委屈耶！！（拒絕離開）」',
          '「哪有還沒到號！！藥師你自己抬頭看叫號機啦，已經跳過 {queueLabel} 了耶！！被無故退隊真的有夠委屈的啦！！」',
          '「明明就已經到號了！！我在旁邊乖乖等到跳號才過來的耶，怎麼還說我沒到號啦！！真的很委屈耶！！」'
        ]
      },
      {
        id: 'ask_birthday',
        scenario: '點擊待領藥藥袋封面詢問病人生日',
        pharmacist_lines: [
          '「請問 {patientName} 的出生年月日是？」',
          '「麻煩核對一下，請問病人 {patientName} 的生日是幾年幾月幾日？」'
        ],
        success_responses: [
          '「病人生日是 {dob}。」',
          '「{patientName} 是 {dob} 生的。」'
        ],
        wrong_dob_responses: [
          '「嗯…應該是 {wrongDob}。」',
          '「我記得是 {wrongDob} 喔。」'
        ],
        fail_responses: []
      },
      {
        id: 'hidden_stacked_rx_complain',
        scenario: '時段四（5% 整齊疊放處方箋）：漏看下方處方箋只發一包藥時的質問',
        pharmacist_lines: [],
        success_responses: [],
        fail_responses: [
          '「欸藥師！！為什麼只給我一包藥？！我下面還疊著其他張處方箋耶！！你沒看到我疊得很整齊嗎？！我還沒領完不走喔，快點幫我把剩下的藥也發出來啦！！」',
          '「等等等等！！怎麼只有一包啦？！我一次交了兩三張處方箋疊在一起耶！！藥師你沒翻開下面看嗎？！快幫我把後面那幾張也拿出來發完啦，我站在這邊等你喔！！」',
          '「哈囉藥師～只發一包就想打發我嗎？！下面壓著我另外的處方箋啦！！我疊那麼整齊你竟然沒發現喔，快點把剩下的藥補給我啦！！」'
        ]
      }
    ]
  };

  let activeBank = FALLBACK_DIALOGUES;
  const interactionMap = new Map();

  function rebuildIndex(bank) {
    activeBank = bank || FALLBACK_DIALOGUES;
    interactionMap.clear();
    (activeBank.interactions || []).forEach((item) => {
      interactionMap.set(item.id, item);
    });
  }

  rebuildIndex(FALLBACK_DIALOGUES);

  // Live load dialogues.json if running over HTTP(S)
  if (typeof global.fetch === 'function' && global.location && /^https?:/.test(global.location.protocol)) {
    global.fetch('dialogues.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && json.openings && Array.isArray(json.interactions)) {
          rebuildIndex(json);
        }
      })
      .catch(() => {});
  }

  function pickRandom(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function formatTemplate(str, vars) {
    if (!str) return '';
    let out = str;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        out = out.split(`{${k}}`).join(String(vars[k] ?? ''));
      });
    }
    return out;
  }

  global.PharmacyDialogues = {
    getOpening(category, vars) {
      const list = (activeBank.openings && activeBank.openings[category]) || activeBank.openings.general;
      return formatTemplate(pickRandom(list), vars);
    },
    getPharmacistLine(id, vars) {
      const item = interactionMap.get(id);
      return formatTemplate(pickRandom(item ? item.pharmacist_lines : []), vars);
    },
    getSuccessResponse(id, vars) {
      const item = interactionMap.get(id);
      return formatTemplate(pickRandom(item ? item.success_responses : []), vars);
    },
    getCustomList(id, field, vars) {
      const item = interactionMap.get(id);
      return formatTemplate(pickRandom(item ? item[field] : []), vars);
    },
    getFailResponse(id, vars) {
      const item = interactionMap.get(id);
      return formatTemplate(pickRandom(item ? item.fail_responses : []), vars);
    },
    getRawBank() {
      return activeBank;
    }
  };
})(window);
