import type { PlaybookId } from './types';

/**
 * Plain-English explainers for each scam playbook. Pure data (no patterns), so
 * the AI endpoint can use these server-side texts instead of client-supplied ones.
 */
export interface PlaybookInfo {
  /** Short name used in the summary: "This looks like a {name}". */
  name: string;
  weight: number;
  howItWorks: string;
  wantsNext: string;
}

export const PLAYBOOKS_INFO: Readonly<Record<PlaybookId, PlaybookInfo>> = {
  'otp-theft': {
    name: 'one-time passcode theft scam',
    weight: 50,
    howItWorks: 'The scammer triggers a real login or payment code to your phone, then asks you to read it back or forward it, often pretending it was sent "by mistake" or that they need it to "verify you".',
    wantsNext: 'That code lets them take over your WhatsApp, email or bank account, or approve a payment. No genuine company or friend ever needs it.',
  },
  'safe-account': {
    name: 'bank "safe account" scam',
    weight: 50,
    howItWorks: 'Someone posing as your bank\'s fraud team, the police or a regulator says your account is at risk and tells you to move your money to a "safe" or "holding" account they control.',
    wantsNext: 'They want you to transfer your savings yourself, so the bank treats it as authorised. Banks never ask you to move money to keep it safe.',
  },
  sextortion: {
    name: 'sextortion scam',
    weight: 50,
    howItWorks: 'A mass email or message claims to have hacked your camera or device and recorded you, sometimes quoting an old leaked password to seem real. It is almost always a bluff sent to millions of people.',
    wantsNext: 'They want a payment, usually in Bitcoin, before a deadline. Paying does not make them go away, and there is usually no video.',
  },
  'hi-mum': {
    name: '"Hi Mum, new number" scam',
    weight: 50,
    howItWorks: 'The scammer pretends to be your child or relative on a "new number" because their phone is lost or broken, chats for a while, then says they urgently need help paying a bill.',
    wantsNext: 'They want you to send money by bank transfer to an account that is not your relative\'s. Call your relative on their old number to check.',
  },
  'job-task': {
    name: 'job or task scam',
    weight: 40,
    howItWorks: 'An unsolicited "recruiter" offers easy remote work, such as liking videos, rating products or "completing orders", with small early payouts to build trust.',
    wantsNext: 'Soon you are asked to pay or "top up" with your own money or crypto to unlock bigger tasks or withdraw earnings, and the money is gone.',
  },
  'tech-support': {
    name: 'tech support or refund scam',
    weight: 40,
    howItWorks: 'A fake alert, renewal notice or "refund department" says your computer is infected, your subscription renewed, or you were refunded too much, and gives you a number to call.',
    wantsNext: 'They want remote access to your computer (AnyDesk, TeamViewer and similar), then your online banking, or payment by gift card to "fix" the problem.',
  },
  prize: {
    name: 'prize, lottery or inheritance scam',
    weight: 40,
    howItWorks: 'You are told you have won a prize, a lottery or an inheritance you never entered or expected.',
    wantsNext: 'They want a "processing", "tax" or "release" fee, your bank details or ID documents before the (non-existent) money can be sent.',
  },
  crypto: {
    name: 'crypto giveaway or recovery scam',
    weight: 40,
    howItWorks: 'A "giveaway" promises to double any crypto you send, or a "recovery service" promises to get back crypto you already lost, or a fake wallet alert asks you to "validate" your wallet.',
    wantsNext: 'They want you to send crypto, pay an upfront fee, or reveal your wallet\'s recovery (seed) phrase, which gives them everything in it.',
  },
  'romance-investment': {
    name: 'romance or investment ("pig-butchering") scam',
    weight: 40,
    howItWorks: 'A stranger starts chatting (often by a "wrong number" message), builds a friendship or romance over weeks, then introduces an investment or trading app with amazing returns.',
    wantsNext: 'They want you to deposit more and more money or crypto into a fake platform that shows fake profits. Withdrawals are always blocked by new "fees".',
  },
  marketplace: {
    name: 'fake buyer or overpayment scam',
    weight: 40,
    howItWorks: 'A "buyer" for something you are selling agrees to pay without seeing it, "overpays", or says you must upgrade your payment account or use their link or courier to receive the money.',
    wantsNext: 'They want you to refund the "difference", pay a fee, scan a QR code or enter card details on a fake payment page. The original payment never existed.',
  },
  'parcel-fee': {
    name: 'parcel delivery fee scam',
    weight: 35,
    howItWorks: 'A text pretending to be a courier says your parcel is on hold and asks for a small "redelivery" or "customs" fee through a link.',
    wantsNext: 'The small fee is bait: the fake payment page steals your card details, and a follow-up call from "your bank" often comes next.',
  },
  'toll-fine': {
    name: 'toll, parking or traffic fine scam',
    weight: 35,
    howItWorks: 'A text claims you have an unpaid toll, parking charge or traffic fine and threatens extra penalties if you do not pay at once through a link.',
    wantsNext: 'They want your card details on a fake payment page. Real fines arrive by post or in the official app, with a reference you can check.',
  },
  tax: {
    name: 'tax refund or tax debt scam',
    weight: 35,
    howItWorks: 'A message pretending to be the tax office says you are owed a refund, or that you owe tax and face arrest or fines unless you pay now.',
    wantsNext: 'They want your bank or card details, ID numbers, or immediate payment, sometimes by gift card or crypto. Tax offices do not text links to refunds or threaten arrest.',
  },
  utility: {
    name: 'utility cut-off scam',
    weight: 35,
    howItWorks: 'A message says your electricity, gas, water or phone service will be disconnected tonight because a bill is unpaid, and gives a number or link to sort it out.',
    wantsNext: 'They want an immediate payment or remote access to your phone. Suppliers do not cut you off with a single text message.',
  },
  rental: {
    name: 'rental deposit scam',
    weight: 45,
    howItWorks: 'A "landlord" offers a cheap property but is abroad or cannot show it, and asks for a deposit or first month\'s rent before any viewing, promising to post the keys.',
    wantsNext: 'They want the deposit by bank transfer or payment app. The property is not theirs, or does not exist.',
  },
  benefits: {
    name: 'government benefit or grant scam',
    weight: 35,
    howItWorks: 'A message says you are eligible for a government payment, grant, rebate or stimulus and must claim it through a link, or that your benefit or ID number has been suspended.',
    wantsNext: 'They want your personal details, ID numbers and bank details, or a "processing fee". Government agencies do not ask for these by text.',
  },
  'account-suspension': {
    name: 'account suspension or "verify your account" scam',
    weight: 30,
    howItWorks: 'A message says your account has been locked, limited or will be closed, and that you must "verify" or "update" your details through a link.',
    wantsNext: 'The link goes to a fake login page that steals your password and one-time codes.',
  },
  charity: {
    name: 'fake charity or disaster appeal',
    weight: 25,
    howItWorks: 'After a disaster or in the news, fake appeals ask for donations by bank transfer, payment app, gift card or crypto.',
    wantsNext: 'They want your money or card details. Give through a registered charity\'s own website instead.',
  },
};
