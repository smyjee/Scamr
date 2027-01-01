import { compile } from './patterns';

// Every cue Scamr looks for, as linear-time patterns over the folded text (see
// patterns.ts for the " " and "…" shorthands). The messages are untrusted, so
// none of these patterns may contain unbounded or nested quantifiers; that is
// enforced for every entry of CUES by tests/unit/redos.test.ts.

const MONEY = '(?:£|\\$|€|₹|(?:rs|inr|usd|aud|cad|gbp|eur|a\\$|c\\$|us\\$)\\.? ?)\\d{1,3}(?:,\\d\\d\\d){0,4}(?:\\.\\d{1,2})?';
const MONEY_AFTER = '\\d{1,6}(?:\\.\\d{1,2})? ?(?:usd|gbp|aud|cad|eur|inr|rupees|rs|pounds|dollars|euros)';
const CODE_WORD = '(?:code|codes|otp|pin|passcode|password|passwords|pin number)';
const CODE_QUAL = '(?:\\d-digit |\\d digit |six-digit |six digit |four digit |verification |security |one-time |one time |otp |login |log-in |access |confirmation |whatsapp |authentication |auth |sms |text |activation |2fa |upi )';
const WHO = '(?:me|us|him|her|them|back|it)';
const MESSENGER = '(?:whatsapp|telegram|signal|wechat|viber|kik|snapchat|wickr|session|line app)';

export const CUES = {
  // ---- generic money / action words -------------------------------------------------
  money: compile([MONEY, MONEY_AFTER]),
  pay: compile([
    'pay', 'pays', 'paying', 'payment', 'payments', 'paid', 'settle', 'settlement', 'transfer', 'wire', 'send money', 'deposit',
    'top up', 'top-up', 'recharge', 'balance due', 'amount due', 'outstanding balance', 'outstanding amount', 'clear (?:the |your )?(?:dues|balance|bill)',
  ]),
  claimAction: compile([
    'claim', 'claims', 'claiming', 'collect (?:your|the)', 'receive (?:your|the)', 'redeem', 'to release', 'to receive', 'to collect', 'to get (?:your|the)', 'apply now', 'register now', 'submit (?:your )?(?:details|information)',
  ]),
  callNow: compile([
    'call (?:us |me |now |immediately |urgently |back |this number |our (?:team|helpline|support|department) |the number )?(?:on |at )?(?:\\+|\\d|0)',
    'call (?:us|me|now|back|immediately|urgently|this number|our helpline|the number below|support)', 'ring (?:us|me|now|back)', 'contact (?:us|me|our officer|the officer|our team) (?:on|at|immediately|now|urgently)', 'dial',
  ]),
  personalDetails: compile([
    '(?:full )?name(?:,| and) (?:address|date of birth|dob)', 'date of birth', 'dob', 'social security number', 'ssn', 'sin number', 'national insurance (?:number)?', 'aadhaar', 'aadhar', 'pan (?:card|number)', 'tfn', 'tax file number', 'passport (?:number|copy|details)', 'driver\'?s licen[cs]e (?:number|copy|photo)', 'id (?:card|proof|documents?|photo)', 'copy of your (?:id|passport|licen[cs]e)', 'bank details', 'card details', 'card number', 'cvv', 'cvc', 'expiry date', 'mother\'?s maiden name',
  ]),

  // ---- A. playbook anchors and supports ------------------------------------------------
  delivery: compile([
    'parcels?', 'packages?', 'shipments?', 'deliver(?:y|ies|ed)?', 'redeliver(?:y)?', 're-deliver(?:y)?', 'courier', 'consignment', 'tracking (?:number|no|id|code)', 'your (?:order|item) (?:is|has been|was|could|will)', 'post office', 'postage', 'depot', 'dispatch',
  ]),
  deliveryProblem: compile([
    'on hold', 'held', 'could not be delivered', "couldn'?t be delivered", 'unable to deliver', 'failed (?:delivery|attempt)', 'delivery (?:failed|attempt|exception)', 'missed (?:you|your delivery)', 'we missed you', 'incomplete (?:address|information)', 'address (?:is )?(?:incomplete|invalid|incorrect|wrong)', 'invalid (?:address|zip|postcode|postal code)', 'update (?:your )?(?:address|delivery (?:details|preferences|address))', 'confirm (?:your )?(?:address|delivery details)', 'reschedule', 'returned to (?:the )?sender', 'will be (?:returned|destroyed)',
  ]),
  fee: compile([
    '(?:small |unpaid |outstanding |redelivery |re-delivery |shipping |customs |handling |delivery |postage |service |processing |release |clearance |admin |administration |verification |activation |registration |unlock |withdrawal |transaction |rescheduling |import |duty )(?:fee|fees|charge|charges)',
    'customs (?:duty|duties|tax)', 'import (?:duty|tax)', 'pay (?:a |the )?(?:small )?(?:fee|charge|amount|balance)', 'fee of', 'charge of',
  ]),
  releaseWords: compile([
    '(?:fee|fees|charge|tax|deposit) (?:to|before|in order to|so (?:we|you) can) (?:release|receive|claim|unlock|withdraw|process|activate|collect|get)',
    '(?:release|unlock|withdrawal|activation|clearance|processing) (?:fee|fees|charge|tax)', 'small fee', 'nominal fee', 'one-time fee', 'refundable (?:fee|deposit)', '(?:pay|paid|payment)…(?:will be |be |get |gets )(?:released|unlocked|credited|processed)',
  ]),
  toll: compile([
    'tolls?', 'toll road', 'toll (?:bill|charge|fee|balance|invoice|notice)', 'e-?z ?pass', 'e-zpass', 'fastrak', 'sunpass', 'fastag', 'linkt', 'e-?toll', 'e-?tag', 'unpaid (?:toll|parking|fine|charge|tickets?)', 'parking (?:fine|ticket|charge|penalty|violation|notice)', 'penalty charge(?: notice)?', 'pcn', 'traffic (?:fine|violation|offen[cs]e|ticket|challan)', 'speeding (?:fine|ticket)', 'congestion charge', 'ulez', 'dart ?charge', 'e-?challan', 'challan', 'infringement(?: notice)?', 'road (?:usage|user) charge', 'outstanding (?:toll|fine)', 'vehicle (?:tax|licen[cs]e) (?:has )?(?:expired|overdue|unpaid)',
  ]),
  tax: compile([
    'tax (?:refund|rebate|return|debt|bill|arrears|owed|payment|credit|reimbursement)', 'tax (?:office|department|authority|agency)', 'unpaid tax(?:es)?', 'overdue tax(?:es)?', 'back taxes', 'hmrc', 'hm revenue', 'irs', 'internal revenue', 'canada revenue', 'cra', 'ato', 'taxation office', 'income tax', 'itr refund', 'gst (?:refund|credit|rebate)', 'revenue (?:agency|service)', 'refund of (?:£|\\$|€|₹|rs)', 'you are (?:due|owed|entitled to) a (?:tax )?refund', 'eligible (?:for|to receive) a (?:tax )?refund', 'overpaid (?:your )?tax',
  ]),
  safeMove: compile([
    '(?:safe|secure|holding|protected|temporary|safety|new secure) (?:bank )?account',
    '(?:move|transfer|send|withdraw) (?:all |all of )?(?:your |the )?(?:money|funds|savings|balance|pension|cash)…(?:safe|secure|protect|new account|holding)',
    '(?:protect|secure|safeguard) (?:your|the) (?:money|funds|savings)', 'withdraw (?:the |your )?(?:cash|money)…(?:courier|collect|officer|agent)', 'courier (?:will|to) collect (?:the |your )?(?:cash|money|card|cards)',
  ]),
  fraudTeam: compile([
    'fraud (?:team|department|prevention|investigation|investigator|squad|unit|officer|desk|alert)', 'security (?:team|department|unit)', '(?:unusual|suspicious|unauthori[sz]ed) (?:activity|transaction|transactions|payment|payments|login|log-in|sign-?in|access|charge|purchase)', 'your account (?:has been|is|was|may be|may have been) (?:compromised|hacked|breached|at risk|targeted)', '(?:someone|a fraudster|criminals?) (?:is|are|has been|have been) (?:using|trying to access|accessing)', 'money laundering', 'insider (?:at|in) (?:the|your) (?:bank|branch)', 'bank (?:staff|employee|insider) (?:is|are|may be) involved',
  ]),
  bankWords: compile(['bank', 'banking', 'your card', 'debit card', 'credit card', 'your account', 'branch', 'building society', 'credit union']),
  accountLocked: compile([
    '(?:account|card|access|profile|service|apple id|wallet|membership|subscription|banking|netbanking|yono|kyc) (?:has been |is |will be |was |is now |is temporarily |has been temporarily |will soon be )?(?:suspended|locked|limited|restricted|disabled|blocked|frozen|deactivated|on hold|closed|terminated|expired|expiring)',
    '(?:verify|confirm|update|validate|reactivate|re-activate|restore|unlock|secure|re-verify) (?:your )?(?:account|identity|details|information|card|payment (?:details|method|information|info)|billing(?: details| information)?|kyc|pan|aadhaar|login|profile|apple id|bank details)',
    'kyc (?:update|pending|expired|verification|not updated|incomplete)', 'avoid (?:suspension|closure|deactivation|being locked)', 'failed to (?:verify|process|renew|update)', 'payment (?:was )?(?:declined|failed|unsuccessful)', 'unable to (?:process|charge|renew|bill)',
  ]),
  shareCode: compile([
    `(?:send|share|give|tell|read|forward|reply with|text (?:back|us)|provide|confirm|repeat|enter|type in|say|pass on) (?:${WHO} )?(?:the |your |that |this |any )?(?:${CODE_QUAL})?${CODE_WORD}`,
    `(?:what is|what's|whats) (?:the |your )?(?:${CODE_QUAL})?${CODE_WORD}`,
    `${CODE_WORD} (?:we|i|they|that we|that i) (?:just )?(?:sent|texted|messaged|sms'?d)`, `(?:i|we) (?:just )?(?:sent|texted|forwarded) (?:you )?(?:a|the|my|an) (?:${CODE_QUAL})?${CODE_WORD}`,
    `(?:sent|texted|came) (?:to )?(?:you|your phone|your number) by mistake`, `by mistake…${CODE_WORD}`, `${CODE_WORD}…by mistake`,
    '(?:send|share|enter|give|type|provide|confirm|import|submit|validate|sending|sharing|entering|giving|typing|providing|confirming|importing|submitting|validating) (?:me |us )?(?:your |the )?(?:12|24|twelve|twenty-four)?(?:-word | word )?(?:seed|recovery|secret|backup|wallet) (?:phrase|words|key)', '(?:send|share|give|provide|enter|submit|sending|sharing|entering|submitting) (?:me |us )?(?:your |the )?private key',
    `(?:send|share|give|read) (?:${WHO} )?(?:the )?(?:numbers?|digits) (?:on|from) the (?:back|card|text)`,
  ]),
  codeAsk: compile([
    '(?:to )?(?:verify|confirm) (?:it\'?s|it is|that it\'?s) (?:really )?you', 'confirm your identity', 'for verification purposes', 'security check', 'to stop (?:the|this) (?:payment|transaction)', 'to cancel (?:the|this) (?:payment|transaction|order)', 'to secure your account',
  ]),
  sextortion: compile([
    '(?:hacked|hacked into|access to|infected|control of|compromised) (?:your )?(?:device|computer|phone|camera|webcam|email|account|laptop|operating system|router)',
    '(?:recorded|filmed|captured) (?:you|a video of you)', 'video of you', 'your (?:webcam|web camera|front camera)', '(?:adult|porn|pornographic|explicit|intimate|private|xxx) (?:site|sites|website|websites|video|videos|photos?|images?|content|pictures?)', '(?:watching|visited|visiting) (?:adult|porn|xxx)', 'i know your password', 'your password is', 'i have (?:your|all your) (?:contacts|passwords|data)',
  ]),
  exposeThreat: compile([
    '(?:send|share|release|publish|leak|forward|upload|distribute|expose) (?:the |this |that |your )?(?:video|videos|photos?|images?|recording|recordings|pictures?|footage)', 'to (?:all )?(?:your |of your )?(?:contacts|friends|family|colleagues|followers)', 'everyone you know', 'ruin your (?:life|reputation)',
  ]),
  familyGreeting: compile([
    'hi (?:mum|mom|dad|mam|mummy|mommy|ma|papa|mother|father)', 'hello (?:mum|mom|dad|mam|mummy|mommy)', 'hey (?:mum|mom|dad|mam)', '(?:mum|mom|dad),? (?:it\'?s|its|this is) me',
  ]),
  newNumber: compile([
    '(?:this is|it\'?s|its) (?:my|your (?:son|daughter|kid|child)\'?s?) (?:new|other|temporary|temp) (?:number|phone|mobile)', '(?:my )?new (?:number|phone number|mobile number)', '(?:lost|broke|dropped|smashed|cracked) my (?:phone|mobile)', 'phone (?:is )?(?:broken|lost|stolen|dead|in the (?:toilet|water))', 'save (?:this|my) (?:new )?number', 'delete (?:the|my) old (?:number|contact)', 'this is my temporary number', 'texting (?:you )?from (?:a|my) (?:friend\'?s|new) (?:phone|number)',
  ]),
  moneyRequest: compile([
    'can you (?:pay|send|transfer|lend|help (?:me )?with|cover|sort)', 'could you (?:pay|send|transfer|lend|help)', '(?:need|needs) (?:you to )?(?:pay|send|transfer)', 'need (?:some |a bit of )?(?:money|cash|help paying|a favour|a favor)', '(?:pay|settle) (?:a |this |my |an )?(?:bill|invoice|rent|payment)', 'send (?:me )?(?:some )?money', "can'?t (?:access|log ?in to|use) my (?:bank|banking|account|app)", 'my (?:bank|banking) (?:app )?(?:is )?(?:locked|blocked|not working)', "i'?ll pay you back", 'pay you back', 'transfer (?:it|the money|it back)', 'borrow',
  ]),
  romance: compile([
    'wrong number', 'wrong person', 'got your number from', 'are you (?:still )?single', 'my love', 'my dear', 'sweetheart', 'darling', 'soul ?mate', 'love you', 'i miss you', 'marry you', 'lonely', 'widow(?:ed|er)?', 'oil rig', 'military (?:base|deployment|doctor|officer)', 'deployed (?:in|to|overseas)', 'peacekeeping', '(?:stuck|stranded|detained|held) (?:at|in) (?:the )?(?:airport|customs|border)', 'sorry to bother you, (?:is|are) (?:this|you)', 'nice to meet you',
  ]),
  investment: compile([
    '(?:investment|trading|forex|crypto|stock|gold) (?:platform|opportunity|app|mentor|group|plan|strategy|expert|advisor|adviser|account|signals?|tips)', 'guaranteed (?:returns?|profits?|income)', '(?:daily|weekly|monthly) (?:returns?|profits?|income) of', '(?:usdt|crypto|bitcoin|forex|gold|futures) (?:trading|investment|mining)', 'liquidity (?:mining|pool)', 'arbitrage', 'my (?:uncle|aunt|mentor|cousin|friend) (?:works|is an? (?:analyst|trader|expert))', 'insider (?:tips?|information)', '(?:withdraw|withdrawal) (?:your )?(?:profits?|earnings|funds)', 'invest (?:with|in|now)', 'invested',
  ]),
  crypto: compile(['bitcoin', 'btc', 'ethereum', 'eth', 'crypto', 'cryptocurrency', 'usdt', 'tether', 'binance', 'coinbase', 'metamask', 'trust wallet', 'crypto wallet', 'nft', 'airdrop', 'token', 'tokens', 'blockchain', 'defi', 'seed phrase', 'recovery phrase']),
  cryptoScam: compile([
    '(?:double|2x|triple|multiply) (?:your |any )?(?:bitcoin|btc|eth|crypto|coins?|usdt|money|investment|deposit)', 'giveaway', 'send (?:\\d{1,4}(?:\\.\\d{1,8})? )?(?:btc|eth|usdt|bitcoin) (?:and|to) (?:get|receive)', 'recover(?:y)? (?:of )?(?:your )?(?:lost |stolen |scammed )?(?:funds|crypto|money|assets|bitcoin|coins)', '(?:fund|funds|asset|crypto) recovery', 'seed phrase', 'recovery phrase', 'secret phrase', 'private key', '12[- ]word', '(?:validate|sync|synchroni[sz]e|verify|rectify|connect) (?:your )?wallet', 'wallet (?:connect|validation|verification|has been (?:suspended|compromised|flagged))', 'claim (?:your )?(?:airdrop|tokens?|reward|nft)', 'elon musk', 'celebrity giveaway',
  ]),
  job: compile([
    '(?:part[- ]time|full[- ]time remote|remote|online|home[- ]based|work from home|flexible|side) (?:job|jobs|work|position|role|opportunit(?:y|ies)|income)', '(?:job|work|employment) (?:opportunity|offer)', '(?:recruiter|hr|hiring manager|recruitment) (?:from|at|team|department)', 'recruit(?:ing|ment)',
    '(?:like|rate|review|subscribe to|follow|boost|optimi[sz]e|promote) (?:youtube |tiktok |instagram |hotel |amazon )?(?:videos?|products?|hotels?|apps?|posts?|channels?|orders?|listings?)', '(?:complete|simple|easy) (?:tasks?|orders?|missions?)', 'tasks? (?:daily|per day|a day)', 'data (?:optimi[sz]ation|boosting)', 'we got your (?:cv|resume|profile|number)', 'your (?:cv|resume|profile) (?:was|has been) (?:shortlisted|selected|recommended)',
  ]),
  earn: compile([
    `(?:earn|make|salary|income|pay|get paid|commission) (?:of )?(?:up to |between |around |from )?(?:${MONEY}|\\d{2,6})…(?:per|a|each|/) ?(?:day|hour|week|hr|task|order)`, '(?:daily|per day|weekly) (?:income|salary|pay|earnings|commission)', 'no experience (?:needed|required|necessary)', 'commission (?:per|for each) (?:task|order|review)',
  ]),
  jobScamAsk: compile(['top up', 'top-up', 'recharge', 'prepay', 'pre-pay', 'deposit', 'negative balance', 'unlock (?:the )?(?:next|higher|vip|premium) (?:level|tasks?)', 'vip (?:level|task|account)', 'combination task', 'training fee', 'registration fee', 'security deposit']),
  techSupport: compile([
    '(?:your )?(?:computer|pc|device|laptop|router|windows|mac|iphone|phone|ip address|system) (?:is |has been |was |may be |might be )?(?:infected|hacked|compromised|at risk|under attack)', 'virus(?:es)? (?:detected|found|alert)', '(?:malware|spyware|trojan) (?:detected|found)', '(?:tech(?:nical)?|computer) support',
    'refund (?:department|team|desk|process)', '(?:we|i) (?:accidentally |mistakenly )?(?:refunded|sent|transferred|credited) (?:you )?(?:too much|extra|the wrong amount)', 'over-?refund(?:ed)?', 'subscription (?:has been |will be |was |is )?(?:renewed|charged|auto-renewed|extended)', '(?:auto[- ]?renewal|renewal) (?:of|for|notice|confirmation)', 'geek ?squad', 'norton', 'mcafee', 'avast', 'kaspersky', 'windows defender', 'apple care', '(?:cancel|dispute) (?:this|the) (?:charge|transaction|subscription|order|renewal)', 'if you did not (?:authori[sz]e|make|place) (?:this|the)',
  ]),
  supportWords: compile(['customer support', 'customer service', 'support (?:team|centre|center|desk|line)', 'helpline', 'help desk', 'toll[- ]free', 'call (?:us|our)']),
  remoteAccess: compile([
    'any ?desk', 'teamviewer', 'team viewer', 'quick ?support', 'quickassist', 'quick assist', 'rustdesk', 'ultraviewer', 'supremo', 'logmein', 'splashtop', 'screenconnect', 'connectwise', 'zoho assist', 'airdroid', 'remote (?:access|desktop|control|support) (?:app|tool|software|session)?', '(?:install|download) (?:an? |the |this )?(?:app|application|software|program|tool) (?:so|to let|to allow|and) (?:i|we|our|the)', 'give (?:me|us) (?:remote )?access to your (?:computer|phone|device|screen)', 'share your screen',
  ]),
  prize: compile([
    "you(?:'ve| have)? (?:won|been selected|been chosen|been picked)", 'winner', 'lottery', 'lucky (?:draw|winner|customer)', 'sweepstakes?', 'prize', 'jackpot', '(?:claim|collect) (?:your )?(?:prize|reward|winnings|gift|award|voucher)', 'inheritance', 'next of kin', 'beneficiary', 'unclaimed (?:funds|estate|fortune|inheritance|money)', '(?:million|m|lakh|crore) (?:usd|dollars|pounds|euros|rupees)', 'compensation funds?', '(?:free|complimentary) (?:iphone|ipad|gift|voucher|cruise|holiday|vacation|car)', 'reward points? (?:expire|expiring|worth)', 'loyalty (?:points|reward) (?:expire|expiring|worth)', 'selected (?:for|to receive) (?:a|an|the)', 'survey reward',
  ]),
  congrats: compile(['congratulations', 'congrats', 'lucky you', 'good news']),
  utility: compile([
    '(?:electricity|power|gas|water|energy|electric|internet|broadband|phone|mobile|sim|landline|wifi) (?:supply |service |connection |line |meter )?(?:will be |is being |has been |is going to be |shall be )?(?:disconnected|cut off|cut|suspended|terminated|shut off|turned off|blocked|deactivated)',
    '(?:disconnection|cut-?off|shut-?off) (?:notice|tonight|today|warning)', '(?:electricity|power|gas|water|energy|electric|utility|hydro) (?:bill|account|connection)', '(?:last month\'?s|previous month) bill (?:was |is )?(?:not|un)(?: )?(?:updated|paid)', 'electricity officer', 'meter (?:reading|update)',
  ]),
  overdueBill: compile(['(?:overdue|unpaid|outstanding|last|final|pending) (?:bill|notice|payment|reminder|invoice|balance)', 'not (?:been )?updated', 'bill (?:is )?(?:overdue|unpaid|pending)', 'tonight', 'at \\d{1,2}(?:[.:]\\d\\d)? ?(?:pm|am)']),
  charity: compile(['donat(?:e|ion|ions|ing)', 'appeal', 'relief (?:fund|effort|work)', 'victims? of', 'earthquake', 'flood(?:s|ing)?', 'wildfires?', 'bushfires?', 'hurricane', 'cyclone', 'typhoon', 'tsunami', 'war (?:in|victims)', 'orphans?', 'orphanage', 'charity', 'fundraiser', 'fundraising', 'gofundme', 'refugees?']),
  charityAsk: compile(['every (?:dollar|pound|rupee|penny|cent)', 'any amount', 'urgently need', 'personal account', 'my account', 'directly to (?:me|my)', 'no one else is helping']),
  marketplace: compile([
    '(?:facebook )?marketplace', 'gumtree', 'craigslist', 'olx', 'kijiji', 'quikr', 'vinted', 'depop', 'offerup', 'your (?:item|listing|ad|advert|advertisement|product)', '(?:is it|is this|is the item) still available', "(?:i|i'?ll|i will|i'?d like to|i want to) (?:buy|take|purchase) (?:it|your|the)", '(?:my|a) (?:courier|mover|agent|shipping agent|driver|cousin|son|daughter) (?:will|to|can) (?:pick ?up|collect)',
  ]),
  marketplaceAsk: compile([
    '(?:sent|paid|overpaid|transferred) (?:you )?(?:extra|more than|too much|the wrong amount|an extra)', 'overpay(?:ment|ed)?', 'refund (?:me )?(?:the )?(?:difference|extra|balance|excess|rest)', '(?:zelle|paypal|interac|venmo|cash app) (?:business )?(?:account )?(?:upgrade|verification|limit)', '(?:upgrade|verify) (?:to |your account to )?(?:a )?business account', 'qr code to (?:receive|get)', '(?:scan|click) (?:the |this )?(?:qr|link) to (?:receive|get|accept)', '(?:receive|accept|confirm) (?:the )?payment (?:here|via|by|through|at)', 'payment (?:is )?(?:pending|on hold)', 'shipping (?:company|insurance|fee)', 'courier (?:fee|charges?)', 'send (?:me )?(?:the )?(?:code|verification code)',
  ]),
  rental: compile(['rent', 'rental', 'flat', 'apartment', 'house', 'room', 'property', 'unit', 'lease', 'tenancy', 'landlord', 'viewing', 'studio', 'condo', 'bedroom', 'holiday home', 'airbnb']),
  rentalRedFlag: compile([
    "(?:i'?m|i am|we are|we'?re) (?:currently )?(?:abroad|overseas|out of (?:the )?(?:country|town|state)|away|working (?:abroad|overseas)|on a mission|deployed)", "(?:can'?t|cannot|unable to|won'?t be able to) (?:show|meet|do (?:a )?viewing|be there)", 'keys? (?:will be )?(?:sent|posted|mailed|couriered|delivered)', '(?:send|mail|post|courier) (?:you )?the keys', 'before (?:the |a )?viewing', 'no viewings?', 'secure (?:it|the (?:property|flat|apartment|room|house)) (?:with|by)', 'other (?:people|tenants|applicants) (?:are )?interested', 'first come,? first served',
  ]),
  rentalPay: compile(['deposit', 'bond', 'holding fee', "first month'?s rent", 'advance rent', 'reservation fee', 'security money']),
  benefits: compile([
    '(?:stimulus|relief|recovery|rebate) (?:check|cheque|payment|grant|fund)', '(?:cost of living|energy|winter fuel|pension|covid|universal credit|centrelink|medicare|social security|ssa|dwp|pm[- ]?kisan|government|federal|state|council|carbon|gst|grocery) (?:payment|grant|rebate|support|benefit|bonus|refund|scheme|relief|allowance)', "(?:you are|you'?re|you have been) (?:eligible|entitled|qualified|approved|selected) (?:for|to)", '(?:grant|benefit|rebate|bonus|subsidy|allowance) (?:of|worth)', '(?:social security number|ssn|national insurance(?: number)?|medicare card|aadhaar|tfn|sin) (?:has been |is |was )?(?:suspended|compromised|blocked|cancelled|canceled|deactivated|used)', 'free government', 'government (?:grant|scheme|portal)', 'benefits? (?:will be |have been |has been )?(?:stopped|suspended|cancelled|canceled)',
  ]),

  // ---- B. tactics --------------------------------------------------------------
  urgency: compile([
    'urgent', 'urgently', 'immediately', 'immediate action', 'asap', 'right now', 'act now', 'act fast', 'today only', 'within (?:\\d{1,3}|an|one|two|twenty-four|twenty four|forty-eight) ?(?:hours?|hrs?|h|minutes?|mins?|days?)', '(?:final|last) (?:notice|warning|reminder|chance|attempt|day)', 'expires? (?:today|tonight|soon|in)', 'expiring (?:today|soon)', 'before (?:midnight|it\'?s too late)', "(?:don'?t|do not) delay", 'time[- ]sensitive', 'deadline', 'as soon as possible', 'hurry', 'limited time', 'only \\d{1,3} (?:left|remaining|hours)', 'tonight', 'by (?:today|tomorrow|end of (?:the )?day)', 'straight away', 'without delay', 'respond (?:now|today|quickly)',
  ]),
  threat: compile([
    'arrest(?:ed)?', 'arrest warrant', 'warrant', 'police (?:will|are on|have been)', 'legal (?:action|proceedings|case)', 'lawsuit', 'prosecut(?:e|ed|ion)', 'court (?:case|summons|order|action|hearing)', 'summons', 'jail', 'prison', 'deport(?:ed|ation)?', '(?:account|card|number|sim|service|licen[cs]e|passport|visa) (?:will be |has been |is being )?(?:closed|suspended|blocked|terminated|cancelled|canceled|deactivated|frozen|revoked|seized)', '(?:late|additional|extra|further) (?:fees?|penalt(?:y|ies)|charges?|fines?)', 'penalt(?:y|ies)', '(?:a|the|pay the|pay a|face a|fine of) fine', 'fined', 'debt collect(?:or|ors|ion)', 'bailiffs?', 'seized', 'criminal (?:case|charges?|record|investigation)', 'digital arrest', 'blacklisted', 'credit (?:score|rating) (?:will be )?(?:affected|damaged)', 'you will (?:lose|be charged)', 'permanently (?:deleted|closed|suspended|blocked|lost)', 'suspension of',
  ]),
  secrecy: compile([
    "(?:don'?t|do not|dont|never|please don'?t) (?:tell|inform|mention|let|discuss (?:this )?with|contact|call|speak to|talk to|share this with|involve) (?:this to )?(?:anyone|anybody|your (?:bank|family|husband|wife|kids|children|son|daughter|friends?|partner|parents?|relatives)|the (?:bank|police|branch|staff|cashier|teller)|bank staff|branch staff|cashier|the (?:bank )?teller|family|friends|others)",
    'keep (?:this|it) (?:a )?(?:secret|confidential|between us|private|quiet|to yourself)', '(?:strictly|highly) confidential', 'between (?:you and me|us two|ourselves)', '(?:if|when) (?:the )?(?:bank|cashier|staff|teller) (?:asks|ask|questions)', 'tell (?:them|the bank|the cashier|the teller|staff) (?:it\'?s|it is|that it\'?s) (?:for )?(?:a |an )?(?:gift|family|holiday|renovation|personal|friend|car)', '(?:our|a) little secret', 'gag order', 'under investigation,? (?:so )?(?:do not|don\'?t)',
  ]),
  authority: compile([
    'police', 'officer', 'detective', 'constable', 'investigator', 'fbi', 'interpol', 'cbi', 'ncb', 'customs (?:officer|department|office|authority)', 'border (?:force|agency|patrol)', '(?:tax|revenue) (?:office|officer|department|agency|authority)', 'government', 'federal', 'court', 'magistrate', 'judge', 'fraud (?:team|department|investigator|investigation)', 'bank\'?s (?:security|fraud)', '(?:social security|immigration|home office|trai|narcotics|cyber (?:cell|crime|police)|crime branch)', 'department of (?:justice|telecommunications|revenue|homeland)', 'law enforcement', 'sheriff', 'marshal', 'federal (?:agent|bureau)', 'reserve bank', 'rbi', 'financial conduct authority', 'fca',
  ]),
  tooGood: compile([
    '(?:guaranteed|risk[- ]free|100%) (?:returns?|profits?|income|approval|win|money)', '(?:double|triple|2x|10x) (?:your )?(?:money|investment|crypto|bitcoin|income)', 'free (?:money|iphone|ipad|gift|cash|vouchers?|bitcoin|crypto|holiday|car)', '(?:easy|quick|fast) (?:money|cash|income)', 'passive income', 'no experience (?:needed|required|necessary)', 'work from home and earn', '\\d{2,4}% (?:returns?|profits?|interest|bonus|gain|gains)', "(?:you(?:'ve| have)? )?won (?:a |an |the )?(?:£|\\$|€|₹|prize|iphone|car|holiday|cash|jackpot|lottery|reward|gift)", '(?:million|lakh|crore) (?:dollars|pounds|rupees|usd|euros)', 'once in a lifetime', 'financial freedom', 'get rich', '(?:£|\\$|€|₹|rs\\.? ?)\\d{1,3}(?:\\.\\d{1,2})? ?(?:million|billion|lakh|crore)', '(?:earn|make) (?:rs\\.? ?|₹)\\d{1,3}(?:,\\d\\d\\d){0,2} (?:a|per|every) (?:day|hour)', 'earn (?:up to )?(?:£|\\$|€|₹)\\d{1,3}(?:,\\d\\d\\d){0,2} (?:a|per|every) (?:day|hour)',
  ]),
  emotional: compile([
    "(?:i'?m|i am) (?:so )?(?:scared|stuck|stranded|desperate|in trouble|in hospital|in the hospital|in jail|broke)", '(?:please|pls|plz) help', 'help me', 'i need your help', '(?:car )?accident', 'hospital', 'emergency', 'operation', 'passed away', 'died', 'dying', 'cancer', 'lonely', 'heartbroken', 'you are my only', 'only you can', 'i trust you', 'god bless', 'children (?:are )?(?:hungry|starving|suffering)', 'i have no one', 'desperate',
  ]),
  moveApp: compile([
    `(?:add|message|text|contact|chat with|reach|join|talk to|find|dm|ping|follow) (?:me|us|him|her|our (?:hr|team|manager|agent|mentor|assistant|recruiter|teacher)|the (?:agent|recruiter|manager|mentor|assistant|teacher)|my (?:assistant|manager)) (?:on|via|at|through|in|using) (?:${MESSENGER})`,
    `(?:${MESSENGER}) (?:me|us|only|group|channel|number|id)`, `(?:move|switch|continue|talk|chat|take this) (?:this |the |our )?(?:chat|conversation|discussion)?…(?:${MESSENGER})`, `(?:join|add) (?:our|the|my|this) (?:${MESSENGER} )?(?:group|channel)…(?:${MESSENGER})?`, 't\\.me/', 'wa\\.me/', `download (?:${MESSENGER})`,
  ]),

  // ---- C. payments ---------------------------------------------------------------
  giftCard: compile([
    '(?:buy|purchase|get|pay (?:with|in|using|via|by)|payment (?:in|by|via)|send (?:me |us )?(?:the )?|in the form of|pick up|scratch|redeem|load|using|donate|donations? (?:in|via|by|using))…gift ?cards?',
    '(?:steam|google play|play store|itunes|apple|amazon|razer gold|vanilla|ebay|sephora|walmart|target|best buy) (?:or (?:steam|google play|itunes|apple|amazon) )?gift ?cards?', '(?:photos?|pictures?|pics?) of (?:the )?(?:codes?|cards?|receipts?)',
    'gift ?cards? (?:codes?|numbers?|photo|photos|pictures?|pins?)', '(?:itunes|apple|google play|play store|steam|amazon|ebay|sephora|target|walmart|razer gold|vanilla|visa gift|paysafe(?:card)?|neosurf|ultimate|best buy) (?:gift )?(?:cards?|vouchers?) (?:codes?|numbers?|worth|of|for|totalling|totaling)', '(?:card|voucher) (?:numbers?|codes?|pins?) (?:on|from) the back', 'scratch (?:off )?the (?:back|panel|silver)', 'paysafecard', 'neosurf', 'razer gold',
  ]),
  cryptoPay: compile([
    '(?:pay|send|deposit|transfer|payment|fee|fees|purchase|buy)…(?:bitcoin|btc|crypto(?:currency)?|usdt|tether|eth(?:ereum)?|litecoin|ltc)', '(?:bitcoin|crypto|btc|coin) (?:atm|kiosk|machine)', 'in (?:bitcoin|btc|crypto|usdt)', '(?:bitcoin|btc|usdt|eth) (?:address|wallet)', 'trc-?20', 'erc-?20',
  ]),
  paymentApp: compile([
    'zelle', 'venmo', 'cash ?app', 'paypal (?:friends and family|friends & family|f&f|f ?& ?f)', 'friends (?:and|&) family', 'upi(?: id| pin| payment)?', 'google pay', 'gpay', 'phonepe', 'paytm', 'bhim', 'interac', 'e-?transfer', 'payid', 'osko', 'apple cash', 'western union', 'moneygram', 'remitly', 'worldremit', 'ria money',
  ]),
  upiId: compile(['[a-z0-9._-]{2,40}@(?:oksbi|okaxis|okhdfcbank|okicici|ybl|paytm|upi|ibl|axl|apl|sbi|icici|hdfcbank|axisbank|kotak|yapl|ikwik|freecharge|pingpay)']),
  cashtag: compile(['\\$[a-z][a-z0-9_]{2,19}']),
  bankDetails: compile([
    '[a-z]{2}\\d{2}(?: ?[a-z0-9][a-z0-9][a-z0-9][a-z0-9]){3,7}(?: ?[a-z0-9]{1,4})?', 'sort ?code:? ?\\d\\d[- ]?\\d\\d[- ]?\\d\\d', '(?:account|a/c|acct|acc)(?: (?:number|no\\.?|#|num))?:? ?\\d{6,18}', 'ifsc(?: code)?:? ?[a-z]{4}0[a-z0-9]{6}', 'bsb:? ?\\d{3}-?\\d{3}', '(?:routing|aba|transit) (?:number|no\\.?|#):? ?\\d{5,9}', 'iban:? ?[a-z]{2}\\d{2}', 'swift(?: code)?:? ?[a-z]{6}[a-z0-9]{2,5}', 'beneficiary (?:name|account|bank)',
  ]),

  // ---- D. contact --------------------------------------------------------------
  replyBait: compile([
    'reply (?:with )?(?:yes|y|stop|1|ok|no|n|confirm)', 'text (?:yes|stop|y|back|confirm)', 'reply (?:to )?(?:this (?:message|text|sms)|to confirm|to claim|to activate|to receive|now)', '(?:respond|reply) (?:to )?(?:claim|confirm|activate|receive)', 're-?open (?:this|the) (?:message|sms|text)…(?:link|activate|click)', '(?:to )?activate (?:the|this) link',
  ]),
  // Used to recognise the sender claiming to be an organisation when it uses a free email address.
  orgWords: compile(['(?:hr|recruitment|claims|billing|accounts|payroll|compliance|security|fraud|customer service|customer care) (?:department|team|desk|officer|manager)', 'hr department', 'recruitment team', 'customer service', 'help ?desk', 'ltd', 'inc', 'limited', 'plc', 'llc', 'corporation', 'pvt', 'official (?:email|team|support)', 'head office']),

  // ---- safety advice (genuine messages) -------------------------------------------
  safety: compile([
    "(?:never|don'?t|do not|won'?t|will not|will never|we'?ll never) (?:share|give|tell|disclose|reveal|ask (?:you )?for|ask you to (?:share|give|tell|move|transfer)|call you to ask)…(?:code|otp|pin|password|passcode|details)",
    '(?:no one|nobody|no-one) (?:from )?(?:us|[a-z]{2,20})? ?(?:will|should) (?:ever )?ask', 'not share (?:this|the|your|it)', "(?:never|don'?t|do not) share (?:it|this|them)", "(?:will |we'?ll )?never (?:call|text|email|message|contact) you to ask", 'number on the back of your card', 'official app', 'log (?:in|on) to (?:the|your|our) (?:app|official)', 'if (?:this|it) wasn\'?t you', "if you didn'?t (?:request|ask for) (?:this|it)", 'ignore this (?:message|email|text)',
  ]),
} as const;

export type CueName = keyof typeof CUES;
