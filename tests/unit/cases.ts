import type { Region } from '../../src/core/contacts';
import type { FindingId, PlaybookId, Verdict } from '../../src/core/types';

// Synthetic example messages, written for these tests. They are modelled on
// common scam scripts but are not real people's messages. Phone numbers use
// ranges reserved for fiction (UK 07700 900xxx, US 555-01xx, AU 0491 570xxx)
// and domains are invented.

export interface Case {
  name: string;
  region: Region;
  text: string;
  /** Expected verdict; scams default to "not Looks OK", benign to "not Likely scam". */
  verdict?: Verdict;
  playbook?: PlaybookId;
  has?: FindingId[];
  not?: FindingId[];
}

export const SCAMS: Case[] = [
  // ---- parcel / delivery fee ----
  { name: 'Royal Mail redelivery fee', region: 'UK', playbook: 'parcel-fee', verdict: 'Likely scam', has: ['link-lookalike', 'release-fee'], text: 'Royal Mail: Your parcel is on hold due to an unpaid shipping fee of £1.45. Pay now to avoid it being returned: https://royalmail-redelivery.top/pay?id=8' },
  { name: 'Evri missed delivery', region: 'UK', playbook: 'parcel-fee', text: 'Evri: We missed you today. To rebook delivery please pay a £0.99 rescheduling fee at evri-rebook.info/uk within 24 hours.' },
  { name: 'USPS address incomplete', region: 'US', playbook: 'parcel-fee', verdict: 'Likely scam', text: 'USPS: Your package could not be delivered due to an incomplete address. Update your details here: https://usps.com-trackinfo.icu/us' },
  { name: 'Canada Post customs', region: 'CA', playbook: 'parcel-fee', text: 'Canada Post: your shipment is held at the depot. A customs fee of $2.99 CAD is required. Pay at canadapost-delivery.click/fee' },
  { name: 'Australia Post', region: 'AU', playbook: 'parcel-fee', text: 'AusPost: We attempted to deliver your parcel but no one was home. Reschedule and pay the $1.80 redelivery fee: auspost-redeliver.xyz' },
  { name: 'India Post', region: 'IN', playbook: 'parcel-fee', text: 'India Post: Your package has arrived at the warehouse but cannot be delivered due to incomplete address information. Please update within 12 hours: indiapost-in.top/track' },
  { name: 'DHL customs duty by short link', region: 'UK', playbook: 'parcel-fee', has: ['link-shortener'], text: 'DHL: Your shipment is on hold. Customs duty of £2.50 must be paid before delivery. bit.ly/3dhlpay' },
  // ---- toll / parking / traffic fines ----
  { name: 'E-ZPass unpaid toll', region: 'US', playbook: 'toll-fine', verdict: 'Likely scam', text: 'E-ZPass: You have an unpaid toll balance of $6.99. To avoid a late fee of $50, pay now at ezpass-tolls.com-pay.top. Final notice.' },
  { name: 'FasTrak', region: 'US', playbook: 'toll-fine', text: 'FasTrak: Our records show an outstanding toll of $4.15. Pay within 24 hours to avoid penalties: https://bayarea-fastrak-pay.info' },
  { name: 'Linkt toll notice', region: 'AU', playbook: 'toll-fine', text: 'Linkt: You have an overdue toll invoice of $12.90. Pay today to avoid additional fees: linkt-pay.live/au' },
  { name: 'UK PCN', region: 'UK', playbook: 'toll-fine', text: 'Notice: You have an unpaid parking penalty charge notice (PCN). Pay £35 today or the fine will increase to £70 and be passed to debt collectors. parking-pcn.uk-pay.top' },
  { name: 'Indian e-challan', region: 'IN', playbook: 'toll-fine', text: 'Your vehicle has an unpaid traffic challan of Rs 500. Pay immediately to avoid court action: echallan-parivahan.top/pay' },
  { name: 'Dart Charge', region: 'UK', playbook: 'toll-fine', text: 'Dart Charge: Your crossing was not paid. Pay the £2.50 charge now to avoid a penalty: dartcharge-payment.help' },
  // ---- tax ----
  { name: 'HMRC refund', region: 'UK', playbook: 'tax', verdict: 'Likely scam', text: 'HMRC: You are due a tax refund of £326.40. Claim it now at hmrc-refund-claim.com before it expires.' },
  { name: 'IRS arrest threat', region: 'US', playbook: 'tax', verdict: 'Likely scam', has: ['threat', 'gift-card'], text: 'This is the IRS. You owe $2,850 in back taxes. A warrant for your arrest will be issued today unless you pay with Apple gift cards. Call 202-555-0143 immediately.' },
  { name: 'CRA refund', region: 'CA', playbook: 'tax', text: 'Canada Revenue Agency: You are eligible to receive a tax refund of $478.20. Submit your details at cra-arc-refund.online to claim.' },
  { name: 'ATO debt', region: 'AU', playbook: 'tax', text: 'ATO: You have an outstanding tax debt. Legal action will commence within 48 hours unless you call 02 5550 1234 to settle the amount.' },
  { name: 'Income tax India', region: 'IN', playbook: 'tax', text: 'Dear Customer, your Income Tax refund of Rs 15,490 has been approved. Please verify your account number to claim: incometax-refund.in.net' },
  // ---- bank safe account ----
  { name: 'safe account UK', region: 'UK', playbook: 'safe-account', verdict: 'Likely scam', has: ['safe-account-transfer', 'secrecy'], text: 'This is the Barclays fraud team. Your account has been compromised. You need to move all your money to a safe account we have set up for you today. Do not tell the branch staff, they may be involved.' },
  { name: 'safe account US police', region: 'US', playbook: 'safe-account', verdict: 'Likely scam', text: 'Officer Miller, Federal fraud unit. Criminals are using your Chase account. Transfer your savings to the secure holding account below to protect your money. Do not discuss this with anyone.' },
  { name: 'courier collects cash AU', region: 'AU', playbook: 'safe-account', text: 'Westpac security team: suspicious transactions were detected. Withdraw the cash today and a courier will collect the money to keep it safe while we investigate.' },
  // ---- Hi Mum ----
  { name: 'hi mum new number', region: 'UK', playbook: 'hi-mum', verdict: 'Likely scam', text: 'Hi Mum, this is my new number, I dropped my phone in the toilet 🙈. Can you save this number? I need you to pay a bill for me urgently, I can’t access my banking app. I’ll pay you back tomorrow x' },
  { name: 'hi dad whatsapp', region: 'AU', playbook: 'hi-mum', text: 'Hey Dad it’s me, lost my phone so texting from a friend’s phone. Can you transfer $850 to this account for my rent, BSB 062-000 account 12345678. Please don’t call, the mic is broken' },
  { name: 'hi mom US', region: 'US', playbook: 'hi-mum', text: 'Hi mom, my phone broke and this is my new number. Can you send $600 through Zelle? It is urgent, I will explain later.' },
  { name: 'hi mummy India', region: 'IN', playbook: 'hi-mum', text: 'Hi mummy this is my new number. My old phone is broken. Can you send me money on UPI rahul.k99@oksbi, it is an emergency.' },
  // ---- romance / pig-butchering ----
  { name: 'wrong number investment', region: 'US', playbook: 'romance-investment', text: 'Sorry, wrong number! Nice to meet you anyway 😊. My uncle is an analyst and I make 30% returns every week on a crypto trading platform. Let me show you, add me on WhatsApp.' },
  { name: 'pig butchering platform', region: 'UK', playbook: 'romance-investment', verdict: 'Likely scam', text: 'My dear, I deposited another 5,000 USDT on the trading platform and my profits are guaranteed. You should invest too, the daily returns of 8% are amazing. Send USDT to TQrZ9w7eKcAb1XnV3hG6pLmD4sYuJ2fT8o' },
  { name: 'military romance', region: 'CA', playbook: 'romance-investment', text: 'My love, I am deployed overseas on a military base and cannot access my bank. Please buy Google Play gift cards worth $500 and send me the codes so I can pay for my leave.' },
  // ---- crypto ----
  { name: 'crypto giveaway', region: 'US', playbook: 'crypto', verdict: 'Likely scam', text: 'Elon Musk official Bitcoin giveaway! Send 0.1 BTC to the address below and receive 0.2 BTC back instantly. bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh. Limited time!' },
  { name: 'crypto recovery', region: 'UK', playbook: 'crypto', text: 'Lost money to a crypto scam? Our certified fund recovery experts can recover your stolen bitcoin. Pay a small fee of £250 upfront and get your funds back. Contact us on Telegram @recoverpro_uk' },
  { name: 'MetaMask seed phrase', region: 'AU', playbook: 'crypto', verdict: 'Likely scam', has: ['share-code'], text: 'MetaMask: your wallet has been flagged for suspicious activity. Validate your wallet within 24 hours by entering your 12-word recovery phrase at metamask-validate.app' },
  // ---- job / task ----
  { name: 'like videos job', region: 'UK', playbook: 'job-task', verdict: 'Likely scam', text: 'Hello! I am Sarah, a recruiter from a digital marketing agency. We have a part-time remote job: just like YouTube videos and earn £50-£300 per day. No experience needed. Contact our HR on WhatsApp to start.' },
  { name: 'task top-up', region: 'IN', playbook: 'job-task', text: 'Part time job opportunity! Complete simple tasks daily and earn Rs 3000 per day. To unlock VIP tasks you need to top up Rs 1000 first. Join our Telegram group t.me/earnfast_tasks' },
  { name: 'product review job US', region: 'US', playbook: 'job-task', text: 'Hi, we got your resume from a job site. We offer flexible online work rating hotels and products, pay $200-$500 per day. Reply YES to get started, then message our manager on Telegram.' },
  { name: 'optimisation tasks CA', region: 'CA', playbook: 'job-task', text: 'Remote position: app data optimization. Earn $800 per week completing 40 orders a day. Each combination task requires a deposit in USDT which is refunded with commission.' },
  // ---- tech support / refund ----
  { name: 'Norton renewal', region: 'US', playbook: 'tech-support', text: 'Your Norton 360 subscription has been auto-renewed for $399.99. If you did not authorize this charge, call our billing department at +1 (808) 555-0187 within 24 hours to cancel and get a refund.' },
  { name: 'Microsoft virus AnyDesk', region: 'UK', playbook: 'tech-support', verdict: 'Likely scam', has: ['remote-access'], text: 'Microsoft Support: your computer is infected with a virus and your bank details are at risk. Please download AnyDesk and give us the 9 digit code so our technician can fix it.' },
  { name: 'over-refund', region: 'AU', playbook: 'tech-support', verdict: 'Likely scam', text: 'Hi, this is the Telstra refund department. We accidentally refunded you too much. Please install TeamViewer so we can help you return the extra amount with gift cards.' },
  // ---- prize / lottery / inheritance ----
  { name: 'lottery fee', region: 'UK', playbook: 'prize', text: 'CONGRATULATIONS!!! You have won £850,000 in the International Lottery. To claim your prize send a processing fee of £150 and your bank details to claims.office.uk@gmail.com' },
  { name: 'inheritance', region: 'US', playbook: 'prize', text: 'Dear beneficiary, I am a lawyer representing an unclaimed estate of $4.5 million. As the next of kin you are entitled to the inheritance. Reply with your full name, address and date of birth.' },
  { name: 'free iPhone survey', region: 'IN', playbook: 'prize', text: 'Congratulations! You have been selected to receive a free iPhone 16. Just pay Rs 99 shipping fee to claim: gift-winner.top/claim' },
  { name: 'loyalty points expiring', region: 'CA', playbook: 'prize', text: 'Your reward points worth $325 expire today! Redeem now at rewards-canada.live before midnight.' },
  // ---- account suspension / verify ----
  { name: 'PayPal limited', region: 'UK', playbook: 'account-suspension', verdict: 'Likely scam', text: 'PayPal: Your account has been limited due to unusual activity. Verify your identity within 24 hours to avoid suspension: paypal-secure-login.com' },
  { name: 'Netflix payment failed', region: 'US', playbook: 'account-suspension', text: 'Netflix: We were unable to process your payment. Your membership will be suspended. Update your payment details: netflix-billing-update.com' },
  { name: 'SBI KYC', region: 'IN', playbook: 'account-suspension', verdict: 'Likely scam', text: 'Dear SBI customer, your YONO account will be blocked today. Please update your PAN KYC immediately by clicking sbi-kyc-update.online' },
  { name: 'Apple ID locked', region: 'AU', playbook: 'account-suspension', text: 'Apple: Your Apple ID has been locked for security reasons. Confirm your details to unlock: appleid.apple.com.verify-account.click' },
  { name: 'Interac e-Transfer verify', region: 'CA', text: 'INTERAC e-Transfer: You have received $250.00 from J. SMITH. Verify your bank details to accept the deposit: interac-etransfer.ca-deposit.top' },
  // ---- utility cut-off ----
  { name: 'India electricity', region: 'IN', playbook: 'utility', verdict: 'Likely scam', text: 'Dear Consumer, your electricity power will be disconnected tonight at 9.30 pm because your previous month bill was not updated. Please immediately contact our electricity officer 9876543210.' },
  { name: 'British Gas cut off', region: 'UK', playbook: 'utility', text: 'British Gas: Your gas supply will be disconnected today due to an overdue bill of £86.20. Pay now to avoid disconnection: britishgas-billing.help' },
  { name: 'Hydro disconnection', region: 'CA', playbook: 'utility', text: 'Hydro One: final notice. Your power will be shut off within 2 hours. Call 1-888-555-0123 now to make a payment by Bitcoin ATM.' },
  // ---- sextortion ----
  { name: 'sextortion email', region: 'US', playbook: 'sextortion', verdict: 'Likely scam', text: 'I know your password is hunter2. I hacked your device and recorded a video of you watching adult websites through your webcam. Send $1,500 in Bitcoin to 1BoatSLRHtKNngkdXEeobR76b53LETtpyT within 48 hours or I will send the video to all your contacts.' },
  { name: 'sextortion UK', region: 'UK', playbook: 'sextortion', text: 'I have access to your phone and your camera. I have intimate videos of you. Pay £900 in BTC or I will share the recording with your family and friends. You have 24 hours.' },
  // ---- charity ----
  { name: 'earthquake appeal', region: 'UK', playbook: 'charity', text: 'Urgent appeal: thousands of children are starving after the earthquake. Every pound helps. Please donate via bank transfer, sort code 20-00-00, account 83746512. God bless you.' },
  { name: 'wildfire gift cards', region: 'AU', playbook: 'charity', text: 'Bushfire relief fund: families have lost everything. Please donate today using Steam or Google Play gift cards and send photos of the codes.' },
  // ---- marketplace ----
  { name: 'Zelle business upgrade', region: 'US', playbook: 'marketplace', verdict: 'Likely scam', text: 'Hi, is your couch still available? I will buy it for asking price. I sent $350 via Zelle but it says you need to upgrade to a business account for $100. Once you pay it, the money will be released.' },
  { name: 'overpayment courier', region: 'UK', playbook: 'marketplace', text: 'Hello, I saw your advert on Facebook Marketplace. I am abroad so my courier will collect the item. I have overpaid you by £200, please refund the difference to my agent.' },
  { name: 'OLX QR code', region: 'IN', playbook: 'marketplace', text: 'I want to buy your sofa listed on OLX. I will pay Rs 12,000 now. Scan this QR code to receive payment, then enter your UPI PIN to confirm.' },
  // ---- rental ----
  { name: 'rental abroad', region: 'UK', playbook: 'rental', verdict: 'Be careful', text: 'Hello, the flat is still available for £650 a month. I am currently working abroad so I cannot show it, but once you pay the deposit and first month’s rent by bank transfer, the keys will be posted to you.' },
  { name: 'rental Canada', region: 'CA', playbook: 'rental', text: 'The apartment is available. I’m out of the country for work so no viewing, but other people are interested. Send the $1,200 deposit by Interac e-Transfer to secure it and I will courier the keys.' },
  // ---- benefits ----
  { name: 'cost of living payment', region: 'UK', playbook: 'benefits', text: 'GOV.UK: You are eligible for a £650 cost of living payment. Apply now before the deadline: gov-uk-support.help/apply' },
  { name: 'stimulus check', region: 'US', playbook: 'benefits', text: 'You have been approved for a $1,400 stimulus relief payment. Submit your SSN and bank details to receive your funds: stimulus-relief-gov.top' },
  { name: 'Centrelink', region: 'AU', playbook: 'benefits', text: 'myGov: You are entitled to a $750 Centrelink support payment. Claim within 24 hours at mygov-au-payment.click' },
  { name: 'PM Kisan', region: 'IN', playbook: 'benefits', text: 'PM Kisan scheme: you are eligible for Rs 6000 government benefit. Download the app and complete registration with your Aadhaar number: pmkisan-apply.top/app' },
  // ---- OTP theft ----
  { name: 'WhatsApp code by mistake', region: 'UK', playbook: 'otp-theft', verdict: 'Likely scam', text: 'Hi sorry, I just sent you a 6 digit code by mistake. Can you send it back to me please? It’s urgent.' },
  { name: 'bank OTP caller', region: 'IN', playbook: 'otp-theft', verdict: 'Likely scam', text: 'This is HDFC Bank. To stop the suspicious transaction on your card, please share the OTP we just sent to your mobile.' },
  { name: 'Amazon order cancel OTP', region: 'US', playbook: 'otp-theft', text: 'Amazon: an order for an iPhone 16 was placed on your account. To cancel this order, reply with the verification code we sent you.' },
  { name: 'Aussie bank code', region: 'AU', playbook: 'otp-theft', text: 'CommBank: We detected unusual activity. A security code has been sent to your phone, please read the code to our agent who will call you shortly to verify it’s you.' },
  // ---- text tricks / mixed ----
  { name: 'P@yPal misspelling', region: 'US', has: ['obfuscated-brand'], text: 'P@yPal: Your acc0unt is on hold. Confirm your details now at pp-resolution.top' },
  { name: 'Cyrillic brand in text', region: 'UK', has: ['homoglyph'], text: 'Аmazon: your order has been suspended. Verify your payment information at amaz-verify.top' },
  { name: 'zero-width split', region: 'US', has: ['invisible-chars'], text: `Pay${'​'}Pal: your account is limited. Verify now at paypal-help-desk.com` },
  { name: 'dangerous scheme', region: 'UK', verdict: 'Likely scam', has: ['link-dangerous-scheme'], text: 'Your invoice is attached, open it here: javascript:alert(document.cookie)' },
  { name: 'confusable brand link', region: 'US', verdict: 'Likely scam', has: ['link-confusable-brand'], text: 'Your account needs attention: https://pаypal.com/signin' },
  { name: 'userinfo link', region: 'UK', has: ['link-userinfo'], text: 'HSBC: A new device was added to your account. If this was not you, cancel here: https://hsbc.co.uk@198.51.100.7/cancel' },
  { name: 'premium-rate callback', region: 'UK', has: ['premium-rate'], text: 'You have a parcel waiting. Call 09011 234567 to arrange delivery before it is returned to sender.' },
  { name: 'freemail recruiter', region: 'CA', has: ['freemail-company'], text: 'Congratulations, your CV was shortlisted by our HR department. Send your SIN number and a copy of your ID to hr.recruitment.canada@gmail.com' },
  { name: 'gift card boss', region: 'US', has: ['gift-card', 'secrecy'], text: 'Are you free? I need you to buy 5 Apple gift cards of $200 for a client. Keep this between us for now and send me the codes on the back.' },
  { name: 'digital arrest India', region: 'IN', verdict: 'Likely scam', has: ['authority', 'threat', 'secrecy'], text: 'This is CBI officer Sharma. A parcel with drugs in your name was seized. You are under digital arrest. Do not tell your family. Transfer Rs 2 lakh to the RBI verification account for clearance.' },
  { name: 'reply Y to activate link', region: 'US', has: ['reply-bait'], text: 'USPS: Your package has been held. Please reply Y, then exit the text and reopen this message to activate the link: usps-hold.top' },
  { name: 'international number', region: 'UK', has: ['intl-number'], text: 'Lloyds Bank: suspicious payment of £1,249 to ELEC-STORE. If this wasn’t you, call our fraud team urgently on +63 917 555 0123.' },
];

export const BENIGN: Case[] = [
  // ---- genuine bank and code messages ----
  { name: 'bank OTP with never share', region: 'UK', text: 'Your Barclays code is 482913. Don’t share this code with anyone, even if they say they are from Barclays. We will never ask for it.', not: ['share-code', 'secrecy'], has: ['safety-advice'] },
  { name: 'WhatsApp code', region: 'US', text: 'Your WhatsApp code: 123-456. You can also tap on this link to verify your phone: v.whatsapp.com/123456. Don’t share this code with others.', not: ['share-code'] },
  { name: 'Google 2FA', region: 'US', text: 'G-583920 is your Google verification code.', not: ['share-code'] },
  { name: 'HDFC OTP India', region: 'IN', text: 'OTP for txn of Rs 1,250.00 at AMAZON on HDFC Bank card ending 4821 is 739104. Valid for 10 mins. Do not share this OTP with anyone for security reasons.', not: ['share-code'] },
  { name: 'card alert Y/N', region: 'UK', text: 'NatWest: Did you try to pay £49.99 at ONLINE STORE on your card ending 1234? Reply Y if it was you or N if not. We’ll never ask for your PIN or passcode.', verdict: 'Looks OK' },
  { name: 'bank locked card genuine', region: 'AU', text: 'Westpac: We’ve placed a temporary block on your card ending 5521 due to suspicious activity. Please call the number on the back of your card. We will never ask you to transfer money.', not: ['playbook-account-suspension'] },
  { name: 'statement ready', region: 'CA', text: 'RBC: Your monthly statement is now available. Sign in to the RBC Mobile app to view it.', verdict: 'Looks OK' },
  { name: 'Interac received genuine', region: 'CA', text: 'Jordan sent you $40.00 (CAD) for pizza night. Deposit it in your banking app.', verdict: 'Looks OK' },
  // ---- genuine deliveries ----
  { name: 'DPD arriving', region: 'UK', text: 'DPD: Your parcel from ASOS is due today between 10:15 and 11:15. Track it at dpd.co.uk/track', verdict: 'Looks OK' },
  { name: 'Amazon shipped', region: 'US', text: 'Amazon: Your package with Kindle Paperwhite has shipped and will arrive Thursday. Track at https://www.amazon.com/progress-tracker', verdict: 'Looks OK' },
  { name: 'Australia Post collect', region: 'AU', text: 'Australia Post: Your parcel is ready to collect from the Fitzroy Post Office from 3pm. Bring ID. auspost.com.au', verdict: 'Looks OK' },
  { name: 'Canada Post delivered', region: 'CA', text: 'Canada Post: Your package was delivered to your mailbox today at 2:14 pm.', verdict: 'Looks OK' },
  { name: 'Flipkart out for delivery', region: 'IN', text: 'Your Flipkart order for Boat Earbuds is out for delivery today. Please keep Rs 0 ready as the order is prepaid.', verdict: 'Looks OK' },
  // ---- friends and family ----
  { name: 'call me urgently', region: 'UK', text: 'Hey, can you call me urgently when you get this? It’s about Saturday.', verdict: 'Looks OK' },
  { name: 'Venmo pizza', region: 'US', text: 'Venmo me $15 for the pizza when you get a sec! 🍕', verdict: 'Looks OK' },
  { name: 'hi mum lift', region: 'UK', text: 'Hi Mum, can you pick me up from football at 6? Love you x', verdict: 'Looks OK' },
  { name: 'new number genuine', region: 'AU', text: 'Hi all, this is my new number, please save it and delete the old one. Cheers, Dan', not: ['playbook-hi-mum'] },
  { name: 'dinner plans', region: 'IN', text: 'Reached home safely. Dinner at Priya’s place tomorrow at 8, don’t be late! 😄', verdict: 'Looks OK' },
  { name: 'congrats message', region: 'CA', text: 'Congratulations on the new job!! So proud of you. Drinks on Friday to celebrate?', verdict: 'Looks OK' },
  { name: 'wrong number polite', region: 'US', text: 'Sorry, wrong number! Hope you have a good day.', verdict: 'Looks OK' },
  { name: 'emoji and accents', region: 'UK', text: 'Café at 10? 👩‍👩‍👧‍👦 The kids want crêpes 😋🇬🇧', verdict: 'Looks OK' },
  { name: 'surprise party secret', region: 'AU', text: 'Don’t tell Sam, but we’re planning a surprise party for his 40th on the 12th. Can you bring a salad?' },
  // ---- services and reminders ----
  { name: 'GP appointment', region: 'UK', text: 'Reminder: you have an appointment at Riverside Surgery on Tue 14 May at 09:40. Reply CANCEL if you can no longer attend.', verdict: 'Looks OK' },
  { name: 'dentist AU', region: 'AU', text: 'Hi Alex, this is a reminder of your dental check-up tomorrow at 2:30pm. See you then!', verdict: 'Looks OK' },
  { name: 'utility bill ready', region: 'UK', text: 'Octopus Energy: Your latest bill is ready. £56.20 will be collected by Direct Debit on 14 March. View it in the Octopus app.', verdict: 'Looks OK' },
  { name: 'tax reminder', region: 'UK', text: 'HMRC reminder: the deadline for your Self Assessment tax return is 31 January. Sign in at gov.uk to file.', not: ['playbook-tax'] },
  { name: 'marketing with stop', region: 'US', text: 'Target: 20% off home decor this weekend only. Shop in the app. Reply STOP to opt out.', verdict: 'Looks OK' },
  { name: 'marketplace genuine', region: 'UK', text: 'Hi, is the bike still available? I can come and collect it on Saturday morning and pay cash.', verdict: 'Looks OK' },
  { name: 'charity newsletter', region: 'UK', text: 'Thank you for supporting our flood appeal last year. Here is how your donation helped families rebuild. You can read the full report on our website.', not: ['playbook-charity'] },
  { name: 'school trip payment', region: 'AU', text: 'Reminder from Greenfield Primary: the Year 4 excursion payment of $25 is due Friday via the school app.', verdict: 'Looks OK' },
  { name: 'flight update', region: 'IN', text: 'IndiGo: Your flight 6E 2134 from DEL to BOM on 12 Jun is delayed. New departure 18:45. We regret the inconvenience.', verdict: 'Looks OK' },
  { name: 'work remote meeting', region: 'CA', text: 'Team standup moved to 10:30 tomorrow. I will share my screen to walk through the Q3 roadmap.', verdict: 'Looks OK' },
  { name: 'rental genuine', region: 'UK', text: 'Hi, thanks for your interest in the flat. Viewings are on Saturday from 11am. Please bring ID and proof of income.', verdict: 'Looks OK' },
  { name: 'job genuine', region: 'US', text: 'Hi Sam, thanks for applying for the Data Analyst role. We would like to invite you to a video interview next Tuesday at 3pm ET.', verdict: 'Looks OK' },
  { name: 'gp link NHS', region: 'UK', text: 'NHS: You are invited to book your flu vaccination. Book through the NHS App or call the surgery.', verdict: 'Looks OK' },
  { name: 'bank safety tips', region: 'UK', text: 'Lloyds will never ask you to move money to a safe account or share a one-time passcode. If in doubt, call us on 159.', not: ['share-code', 'playbook-safe-account'] },
  { name: 'UPI received', region: 'IN', text: 'Rs 500.00 credited to your a/c XX4521 by UPI from ANIL KUMAR. Ref 431298765012.', verdict: 'Looks OK' },
  { name: 'telco data usage', region: 'AU', text: 'Telstra: You have used 80% of your monthly data allowance. Your allowance resets on the 3rd.', verdict: 'Looks OK' },
  { name: 'grandma birthday gift card', region: 'US', text: 'Happy birthday sweetie! I put a little gift card in your card, have fun at the mall. Love, Grandma' },
  { name: 'long genuine email', region: 'UK', text: 'Hi everyone,\n\nJust a quick note about the village fete on Sunday. We still need volunteers for the cake stall and the tombola. Parking is at the school field.\n\nThanks,\nMargaret' , verdict: 'Looks OK' },
];
