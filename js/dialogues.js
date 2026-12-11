/**
 * Dialogue Loader & Offline Mirror of dialogues.json
 * Automatically attempts to fetch ./dialogues.json when served over HTTP so edits to dialogues.json
 * take effect immediately, while providing an identical offline fallback for file:// standalone play.
 */
(function (global) {
  'use strict';

  const FALLBACK_DIALOGUES = {
    "openings": {
      "general": [
        "「藥師你好，我要領藥。」",
        "「不好意思，請問這裡領藥嗎？」",
        "「麻煩一下，我剛批完價過來拿藥。」",
        "「你好，這是我今天的藥單，再麻煩您了。」"
      ],
      "continuous_refill": [
        "「藥師你好，我來領慢性病連續處方箋的藥。」",
        "「這個月又來拿慢箋的藥了，麻煩幫我看一下。」",
        "「你好，我是來領慢箋的，單子都在桌上。」",
        "「藥師早安，慢性病處方箋已經去報到抽號了，給您。」"
      ],
      "early_uncalled": [
        "「請問我的藥好了嗎？」",
        "「不好意思，我趕時間，可以先幫我看一下我的藥包好了沒嗎？」",
        "「藥師你好，我來拿藥。」"
      ],
      "missing_rx_tricky": [
        "「藥師你好，我領慢箋的藥，號碼單放櫃台上了喔！」",
        "「你好，我已經先去櫃檯過卡拿到今天的領藥號了，給您這張單子。」",
        "「藥師麻煩拿藥，今天的領藥號碼在這張收據／號碼牌上。」"
      ],
      "multi_rx": [
        "「藥師你好，我今天一次看比較多科，有好幾張處方箋一起領喔。」",
        "「不好意思，我順便幫家裡一起領藥，東西全部放在櫃台上了。」",
        "「麻煩您，這幾張單子都要領藥，辛苦了！」",
        "「你好，今天有一般藥也有慢箋，我全部攤在這裡給您看。」"
      ],
      "stacked_rx_silent": [
        "「藥師你好，我要領藥。」",
        "「你好，麻煩幫我拿藥。」"
      ]
    },
    "interactions": [
      {
        "id": "ask_nhi",
        "scenario": "提醒領藥人出示健保卡（未拿健保卡或複數處方漏拿部分健保卡）",
        "pharmacist_lines": [
          "「不好意思，麻煩請出示病人的健保卡。」",
          "「領藥需要核對健保卡喔，請將健保卡交給我。」"
        ],
        "success_responses": [
          "「啊不好意思！這是健保卡，放在櫃台上了。」",
          "「哎呀我以為剛剛批價完收起來就不用了，馬上給您健保卡！」",
          "「對不起對不起，健保卡還在皮夾裡，這張給您！」"
        ],
        "fail_responses": [
          "「蛤？！健保卡明明就已經放在櫃台上了耶！！你眼睛是長在頭頂上喔？還叫我再拿一次，當我時間很多陪你在這耗？等一下我就去院長信箱寫你名字！」",
          "「不是吧！健保卡我早就放桌上了啊！！自己眼瞎沒看到還敢在這邊大小聲，害我翻包包翻半天，你這態度是想上新聞是不是？！」",
          "「欸我明明就有放健保卡，只是被單子壓住而已！手長在身上不會自己撥開看喔？領納稅人的健保薪水還這麼大牌，信不信我現在就客訴你？！」",
          "「健保卡在桌上了啊！！被壓住不會自己翻一下嗎？難怪只能在這種小窗口數藥丸，連找張卡的智商都沒有，再刁難我試試看！」"
        ]
      },
      {
        "id": "reject_credit",
        "scenario": "提醒領藥人拿錯成信用卡，請更換為健保卡",
        "pharmacist_lines": [
          "「您拿出來的是信用卡喔，麻煩幫我換成健保卡。」",
          "「不好意思，這張是信用卡，我們這裡需要看健保卡。」"
        ],
        "success_responses": [
          "「哎呀真抱歉，皮夾抽太快拿成信用卡了！這張才是健保卡。」",
          "「哈哈好糗喔，剛刷卡繳費完順手遞錯張，馬上換健保卡給您！」",
          "「拍謝拍謝，眼花拿成信用卡了，這張才對！」"
        ],
        "fail_responses": [
          "「哪有！！我明明就有把健保卡放桌上啊！！旁邊那張信用卡是我故意放出來測試你專業度的啦，結果你果然連看都不看就亂栽贓，你給我記住！」",
          "「蛤？！你把老花眼鏡戴好再看清楚一點啦！！這張綠色還有照片的哪是信用卡？！你們醫院請人是不用做視力測驗嗎？」",
          "「你是不是太累產生幻覺了啦！！誰會拿信用卡來領藥，當我白痴嗎？隨便污辱病人智商，我手機已經開錄影了喔，你再講一次看看！」",
          "「不是欸，這張就是健保卡吧？果然書讀一半考不上醫學系只能來當數藥工，連健保卡跟信用卡都分不清楚，等一下投訴單上我一定幫你好好宣傳！」"
        ]
      },
      {
        "id": "mismatch_nhi",
        "scenario": "提醒領藥人出示的健保卡姓名與處方箋不符",
        "pharmacist_lines": [
          "「這張健保卡的姓名資料與處方箋不符，請換正確的證件。」",
          "「不好意思，這張健保卡不是處方箋上的本人，麻煩更換正確健保卡。」"
        ],
        "success_responses": [
          "「喔對不起！我拿到家人的健保卡了，這張才是病人的健保卡！」",
          "「哎呀全家健保卡都放同一個夾層，拿錯張了，不好意思馬上換！」",
          "「真的耶！拿到我家人的卡了，這張才是正確的！」"
        ],
        "fail_responses": [
          "「怎麼可能不符！！這張健保卡上面印的明明就是處方箋本人沒錯啊！！你不識字不要出來害人好嗎？再拖我時間我就直接叫記者來！」",
          "「蛤？！我有拿錯嗎？明明三個字一模一樣啊！！外面排隊排成這樣、發藥慢得跟烏龜一樣，你還有閒工夫在這邊找我碴？你執照號碼幾號我拍一下！」",
          "「沒有不符啦！！你把眼睛貼到玻璃上仔細看清楚好不好，這張就是本人啦！！飯可以亂吃話不可以亂說，平白無故懷疑我冒領，小心我告你毀謗！」",
          "「啥鬼啦？你要不要聽聽看你現在在講甚麼？字印那麼大你還看不懂，你們醫院的員工訓練是都教你們怎麼激怒病人嗎？！」"
        ]
      },
      {
        "id": "ask_refill_slip",
        "scenario": "連續處方箋第 2、3 次領藥：請領藥人出示本次領藥號碼牌／收據",
        "pharmacist_lines": [
          "「您這是連續處方箋第 2、3 次領藥，麻煩出示本次的領藥號碼牌或收據。」",
          "「請問今天報到後的領藥號碼牌或連處收據在哪裡？需要確認本次領藥號喔。」"
        ],
        "success_responses": [
          "「啊不好意思忘記拿給您！這張{slipKind}上面有今天的領藥號。」",
          "「喔喔我塞在口袋忘了掏出來，這張{slipKind}給您！」",
          "「拍謝，原來要看今天新印的這張{slipKind}，給您！」"
        ],
        "fail_responses": [
          "「不是吧！！我根本就已經放桌上了！！自己眼殘沒看清楚還一直跟我要，你們醫院的薪水這麼好混喔？」",
          "「蛤？！單子我明明早就交出來了啦！！就夾在紙下面，你不會自己翻一下嗎？效率這麼差還敢推到我頭上，等一下我就去填申訴單！」",
          "「我來領這麼多次從來不用補拿什麼號碼單，就你規矩最多！別家醫院都直接給藥，就你故意刁難老人家，你是不是真的很想上新聞？！」"
        ]
      },
      {
        "id": "ask_missing_rx",
        "scenario": "連續處方箋第 2、3 次領藥：領藥人只給號碼單、沒主動給處方箋（防漏蓋章）",
        "pharmacist_lines": [
          "「不好意思，麻煩把您的連續處方箋正本也拿給我喔，我們需要核對跟蓋藥師章。」",
          "「您只給了今天的領藥號碼單，連續處方箋本體也要出示才能調劑蓋章喔！」"
        ],
        "success_responses": [
          "「啊哈哈我以為給今天的號碼單就好了！慢箋在這裡，給您蓋章！」",
          "「喔對喔還要蓋章！我收在資料夾裡差點忘了拿出來，給您！」",
          "「不好意思，上次在別家好像沒拿出來…這張連續處方箋給您！」"
        ],
        "fail_responses": [
          "「蛤？！處方箋我明明就攤在櫃台正中間了啊！！那麼大一張 A4 白紙你都沒看到，你上班是在閉著眼睛夢遊喔？快點把藥拿出來不要逼我發火！」",
          "「你眼睛還好嗎？！處方箋早就給你放在桌上了啦！！電腦裡面都有連線紀錄不會自己查喔？不要隨便污賴別人偷藏處方箋，我認識你們院長喔！」",
          "「我都有乖乖交出來耶，誰漏給你處方箋了？排隊排到腳都要斷了，還要在這裡聽你廢話連篇，再不給我藥我就直接站這不走了，看誰比較難看！！」"
        ]
      },
      {
        "id": "wrong_window_b",
        "scenario": "時段三／四：領藥人拿 B 窗口的號碼排到 A 窗口，請對方前往 B 窗口",
        "pharmacist_lines": [
          "「不好意思，您拿的是 B 窗口的領藥號，麻煩改至隔壁 B 窗口領藥喔！」",
          "「這張是 B 窗口的號碼，我們這裡是 A 窗口，請移駕至隔壁 B 窗口。」"
        ],
        "success_responses": [
          "「啊不好意思我排錯窗口了！我馬上過去隔壁 B 窗口，謝謝藥師！」",
          "「哎呀看成這邊比較短就排進來了，拍謝我去 B 窗口！」",
          "「喔喔原來分 A 跟 B 窗口，謝謝提醒，我現在過去！」"
        ],
        "partial_b_removed_responses": [
          "「喔對對！B 窗口那張我等一下再去隔壁領，先麻煩您幫我發 A 窗口的藥喔！」",
          "「啊那張分到 B 窗口喔，我先收起來，剩下的 A 窗口再麻煩藥師了！」"
        ],
        "fail_responses": [
          "「蛤？！你再看清楚一點啦！！我明明就是 A 窗口的號碼（{queueLabel}），我在這邊排隊等半天了耶！！你現在叫我去隔壁重排是把我當猴耍嗎？藥沒給我，我今天死都不會走！」",
          "「不是吧！！我排超久的耶，上面清清楚楚寫著我是 A 窗口（{queueLabel}）啊！！平白無故把病人踢皮球趕去隔壁，你是在故意找碴嗎？多看一眼，不要給我混薪水！」",
          "「欸等等！！我哪有排錯窗口！！今天領藥號就是 {queueLabel} 啊，這就是 A 窗口沒錯吧？！叫一個等這麼久的人重排，你是在浪費我時間嗎？信不信我讓你今天下不了班！！」"
        ]
      },
      {
        "id": "reconfirm_dob",
        "scenario": "領藥人回覆病人生日與電腦不符，藥師請其再次確認",
        "pharmacist_lines": [
          "「這個生日跟系統資料不太一樣，可以請您再確認一次病人生日嗎？」",
          "「不好意思，您剛剛說的生日好像不太對，再幫我確認一下病人的出生年月日喔。」"
        ],
        "success_responses": [
          "「哎呀對不起我剛唸錯了！正確的病人生日是 {dob}！」",
          "「哈哈拍謝我剛報成我自己的生日了，病人是 {dob} 才對！」",
          "「喔喔我看一下健保卡…對不起記錯年份了，是 {dob}！」"
        ],
        "fail_responses": [
          "「蛤？！我剛剛講的 {dob} 明明就完全正確啊！！跟健保卡還有電腦一模一樣吧！！質疑我連自己家人幾號生都記錯，你是不是吃飽沒事做？！」",
          "「哪有不對啦！！我剛唸得清清楚楚就是 {dob} 耶！！你耳朵重聽沒聽到還敢反過來問我，莫名其妙！再問一次我就直接去客訴你態度惡劣！」",
          "「沒有講錯啦！！就是 {dob} 沒錯啊！！平白無故被當成詐騙集團審問，你們大醫院都這樣羞辱病人的嗎？等一下新聞見啦！！」"
        ]
      },
      {
        "id": "not_called",
        "scenario": "領藥人號碼尚未到號（時段四中任一張未到號即可退回），請對方稍候",
        "pharmacist_lines": [
          "「不好意思，您的領藥號碼尚未到號，麻煩先在候藥區稍候叫號。」",
          "「目前還沒叫到您的號碼喔，請先到旁邊座位稍等燈號跳到再來領藥。」"
        ],
        "success_responses": [
          "「不好意思我看錯燈號了！那我先去旁邊等叫號，謝謝藥師！」",
          "「喔喔原來還沒跳到我的號碼，拍謝我先退回去等！」",
          "「好的好的，我以為先排比較快，我等叫號再過來！」"
        ],
        "fail_responses": [
          "「蛤？！上面燈號明明已經叫到 {calledMax} 了耶！！我的號碼 {queueLabel} 早就過號了啦！！等這麼久還想把我趕回去重排，你是不是看我不爽故意耍我？！我今天偏不走！」",
          "「哪有還沒到號！！你自己抬頭看叫號機啦，已經跳過 {queueLabel} 了耶！！自己系統爛到顯示不同步還敢兇病人，我現在就打電話投訴你！」",
          "「明明就已經到號了！！我在旁邊乖乖盯著螢幕跳號才過來的耶，怎麼還說我沒到號啦！！你要不要自己出來看你們那台破燈號機顯示幾號，別逼我在大廳大叫喔！！」"
        ]
      },
      {
        "id": "ask_birthday",
        "scenario": "點擊待領藥藥袋封面詢問病人生日",
        "pharmacist_lines": [
          "「請問 {patientName} 的出生年月日是？」",
          "「麻煩核對一下，請問病人 {patientName} 的生日是幾年幾月幾日？」"
        ],
        "success_responses": [
          "「病人生日是 {dob}。」",
          "「{patientName} 是 {dob} 生的。」"
        ],
        "wrong_dob_responses": [
          "「嗯…應該是 {wrongDob}。」",
          "「我記得是 {wrongDob} 喔。」"
        ],
        "fail_responses": []
      },
      {
        "id": "hidden_stacked_rx_complain",
        "scenario": "時段四（5% 整齊疊放處方箋）：藥師漏看下方處方箋只發了一包藥，領藥人留在窗口用超大對話框質問（不扣分、純惱人）",
        "pharmacist_lines": [],
        "success_responses": [],
        "fail_responses": [
          "「欸！！為什麼只給我一包藥？！我下面還疊著其他張處方箋耶！！我好心幫你疊得那麼整齊，你就完全不用翻開檢查喔？拿這點薪水摸魚摸成這樣，快點把剩下的藥拿出來，不然我現在就叫你們主管過來！」",
          "「等等等等！！怎麼只有一包啦？！我一次交了兩三張處方箋耶！！你發藥都閉著眼睛隨便抓一包敷衍了事喔？萬一吃出問題你賠得起嗎？！快把後面那幾張也拿出來，別浪費我的時間！！」",
          "「哈囉？為甚麼只給一包？！我其他張處方箋是隱形的嗎？！！我給你這麼多張，你連看都不看一眼就在那邊發呆，你們醫院的醫療品質就這樣？再不把剩下的藥給我，我馬上客訴到你丟工作！！」"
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
