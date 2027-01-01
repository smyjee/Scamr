// Commonly impersonated brands and organisations, adapted from Linkr's list and
// extended with the US, UK, Canada, India and Australia names scam texts use.
//
// `domains` are official domains (matched as the host or any subdomain of it).
// `keywords` are the names scammers embed in domains (used by brandcheck.ts).
// `strict` means a keyword only matches a domain as a whole word (avoids
// "purchase" -> chase). `country` allows country-code endings such as amazon.de.
// `says` are lowercase phrases that count as the message naming the brand
// (matched on whole words in the normalised text). `SAYS` are case-sensitive
// phrases for short names that are also ordinary words ("EE", "ATO").
export type BrandKind = 'bank' | 'payment' | 'courier' | 'government' | 'tax' | 'toll' | 'telecom' | 'utility' | 'tech' | 'shop' | 'crypto' | 'social' | 'other';

export interface Brand {
  name: string;
  kind: BrandKind;
  keywords: readonly string[];
  domains: readonly string[];
  strict?: boolean;
  country?: boolean;
  says?: readonly string[];
  SAYS?: readonly string[];
}

export const BRANDS: readonly Brand[] = [
  // Payments and big tech
  { name: 'PayPal', kind: 'payment', keywords: ['paypal'], domains: ['paypal.com', 'paypal.me', 'paypalobjects.com', 'paypal-community.com'], country: true, says: ['paypal'] },
  { name: 'Apple', kind: 'tech', keywords: ['apple', 'icloud', 'itunes', 'appleid'], domains: ['apple.com', 'icloud.com', 'me.com', 'mac.com', 'itunes.com', 'apple.news', 'apple.co'], strict: true, says: ['apple id', 'apple support', 'apple pay', 'icloud', 'itunes', 'apple account'], SAYS: ['Apple'] },
  { name: 'Microsoft', kind: 'tech', keywords: ['microsoft', 'office365', 'outlook', 'onedrive', 'sharepoint', 'hotmail', 'xbox', 'microsoftonline'], domains: ['microsoft.com', 'microsoftonline.com', 'live.com', 'outlook.com', 'office.com', 'office365.com', 'hotmail.com', 'msn.com', 'onedrive.com', 'sharepoint.com', 'xbox.com', 'bing.com', 'windows.com', 'azure.com', 'skype.com', 'aka.ms'], country: true, says: ['microsoft', 'windows defender', 'office 365', 'office365', 'onedrive', 'xbox'] },
  { name: 'Google', kind: 'tech', keywords: ['google', 'gmail', 'youtube'], domains: ['google.com', 'gmail.com', 'youtube.com', 'youtu.be', 'g.co', 'goo.gl', 'googlemail.com', 'withgoogle.com', 'google.dev'], country: true, says: ['google', 'gmail', 'youtube'] },
  { name: 'Amazon', kind: 'shop', keywords: ['amazon', 'primevideo'], domains: ['amazon.com', 'a.co', 'amzn.to', 'amzn.eu', 'primevideo.com', 'audible.com', 'amazon.jobs'], country: true, says: ['amazon', 'amazon prime', 'prime video'] },
  { name: 'Netflix', kind: 'tech', keywords: ['netflix'], domains: ['netflix.com', 'nflxext.com'], country: true, says: ['netflix'] },
  { name: 'Norton', kind: 'tech', keywords: ['norton', 'nortonlifelock'], domains: ['norton.com'], strict: true, says: ['norton', 'norton 360', 'nortonlifelock'] },
  { name: 'McAfee', kind: 'tech', keywords: ['mcafee'], domains: ['mcafee.com'], says: ['mcafee'] },
  { name: 'Geek Squad', kind: 'tech', keywords: ['geeksquad'], domains: ['geeksquad.com', 'bestbuy.com'], says: ['geek squad', 'geeksquad'] },
  // US banks
  { name: 'Chase', kind: 'bank', keywords: ['chase', 'jpmorgan'], domains: ['chase.com', 'jpmorganchase.com', 'jpmorgan.com'], strict: true, says: ['chase bank', 'jpmorgan'], SAYS: ['Chase', 'CHASE'] },
  { name: 'Bank of America', kind: 'bank', keywords: ['bankofamerica', 'bofa'], domains: ['bankofamerica.com', 'bofa.com'], strict: true, says: ['bank of america', 'bofa'] },
  { name: 'Wells Fargo', kind: 'bank', keywords: ['wellsfargo'], domains: ['wellsfargo.com', 'wf.com'], says: ['wells fargo', 'wellsfargo'] },
  { name: 'Citi', kind: 'bank', keywords: ['citibank', 'citi'], domains: ['citi.com', 'citibank.com', 'citibankonline.com'], strict: true, says: ['citibank', 'citi bank'] },
  { name: 'Capital One', kind: 'bank', keywords: ['capitalone'], domains: ['capitalone.com', 'capitalone.co.uk'], says: ['capital one', 'capitalone'] },
  { name: 'U.S. Bank', kind: 'bank', keywords: ['usbank'], domains: ['usbank.com'], says: ['us bank', 'u.s. bank', 'usbank'] },
  { name: 'Navy Federal', kind: 'bank', keywords: ['navyfederal'], domains: ['navyfederal.org'], says: ['navy federal'] },
  // UK banks
  { name: 'Barclays', kind: 'bank', keywords: ['barclays', 'barclaycard'], domains: ['barclays.co.uk', 'barclays.com', 'barclaycard.co.uk', 'barclays'], says: ['barclays', 'barclaycard'] },
  { name: 'HSBC', kind: 'bank', keywords: ['hsbc'], domains: ['hsbc.co.uk', 'hsbc.com', 'hsbc'], strict: true, country: true, says: ['hsbc'] },
  { name: 'Lloyds Bank', kind: 'bank', keywords: ['lloyds', 'lloydsbank'], domains: ['lloydsbank.com', 'lloyds.com', 'lloydsbankinggroup.com', 'lloydsbank.co.uk'], says: ['lloyds', 'lloyds bank'] },
  { name: 'NatWest', kind: 'bank', keywords: ['natwest'], domains: ['natwest.com', 'natwestgroup.com'], says: ['natwest'] },
  { name: 'Santander', kind: 'bank', keywords: ['santander'], domains: ['santander.co.uk', 'santander.com'], country: true, says: ['santander'] },
  { name: 'Halifax', kind: 'bank', keywords: ['halifax'], domains: ['halifax.co.uk', 'halifax-online.co.uk'], says: ['halifax'] },
  { name: 'Nationwide', kind: 'bank', keywords: ['nationwide'], domains: ['nationwide.co.uk', 'nationwide.com'], SAYS: ['Nationwide', 'NATIONWIDE'] },
  { name: 'Monzo', kind: 'bank', keywords: ['monzo'], domains: ['monzo.com', 'monzo.me'], strict: true, says: ['monzo'] },
  { name: 'Revolut', kind: 'bank', keywords: ['revolut'], domains: ['revolut.com', 'revolut.me'], says: ['revolut'] },
  // Canadian banks and payments
  { name: 'RBC', kind: 'bank', keywords: ['rbc', 'rbcroyalbank'], domains: ['rbc.com', 'rbcroyalbank.com'], strict: true, says: ['rbc', 'royal bank of canada'] },
  { name: 'TD Bank', kind: 'bank', keywords: ['tdbank', 'tdcanadatrust'], domains: ['td.com', 'tdbank.com'], says: ['td bank', 'td canada trust'] },
  { name: 'Scotiabank', kind: 'bank', keywords: ['scotiabank'], domains: ['scotiabank.com'], says: ['scotiabank'] },
  { name: 'BMO', kind: 'bank', keywords: ['bmo'], domains: ['bmo.com'], strict: true, says: ['bmo', 'bank of montreal'] },
  { name: 'CIBC', kind: 'bank', keywords: ['cibc'], domains: ['cibc.com'], strict: true, says: ['cibc'] },
  { name: 'Interac', kind: 'payment', keywords: ['interac'], domains: ['interac.ca'], says: ['interac'] },
  // Australian banks
  { name: 'Commonwealth Bank', kind: 'bank', keywords: ['commbank', 'commonwealthbank', 'netbank'], domains: ['commbank.com.au', 'cba.com.au'], says: ['commbank', 'commonwealth bank', 'netbank'] },
  { name: 'NAB', kind: 'bank', keywords: ['nab'], domains: ['nab.com.au'], strict: true, says: ['national australia bank'], SAYS: ['NAB'] },
  { name: 'Westpac', kind: 'bank', keywords: ['westpac'], domains: ['westpac.com.au'], says: ['westpac'] },
  { name: 'ANZ', kind: 'bank', keywords: ['anz'], domains: ['anz.com', 'anz.com.au'], strict: true, SAYS: ['ANZ'] },
  // Indian banks and payments
  { name: 'State Bank of India', kind: 'bank', keywords: ['sbi', 'onlinesbi', 'yonosbi'], domains: ['sbi.co.in', 'onlinesbi.sbi', 'sbi'], strict: true, says: ['state bank of india', 'yono'], SAYS: ['SBI'] },
  { name: 'HDFC Bank', kind: 'bank', keywords: ['hdfc', 'hdfcbank'], domains: ['hdfcbank.com', 'hdfc.com'], strict: true, says: ['hdfc'] },
  { name: 'ICICI Bank', kind: 'bank', keywords: ['icici', 'icicibank'], domains: ['icicibank.com'], strict: true, says: ['icici'] },
  { name: 'Axis Bank', kind: 'bank', keywords: ['axisbank'], domains: ['axisbank.com'], says: ['axis bank'] },
  { name: 'Paytm', kind: 'payment', keywords: ['paytm'], domains: ['paytm.com'], says: ['paytm'] },
  { name: 'PhonePe', kind: 'payment', keywords: ['phonepe'], domains: ['phonepe.com'], says: ['phonepe'] },
  // Couriers
  { name: 'USPS', kind: 'courier', keywords: ['usps'], domains: ['usps.com', 'usps.gov'], strict: true, says: ['usps', 'us postal service', 'postal service'] },
  { name: 'UPS', kind: 'courier', keywords: ['ups'], domains: ['ups.com'], strict: true, country: true, SAYS: ['UPS'] },
  { name: 'FedEx', kind: 'courier', keywords: ['fedex'], domains: ['fedex.com'], strict: true, country: true, says: ['fedex'] },
  { name: 'DHL', kind: 'courier', keywords: ['dhl'], domains: ['dhl.com', 'dhl.de', 'dhl.co.uk', 'dhlparcel.co.uk', 'dhl.fr'], strict: true, country: true, says: ['dhl'] },
  { name: 'Royal Mail', kind: 'courier', keywords: ['royalmail'], domains: ['royalmail.com', 'royalmail.co.uk', 'royalmailgroup.com'], says: ['royal mail', 'royalmail'] },
  { name: 'Evri', kind: 'courier', keywords: ['evri', 'myhermes'], domains: ['evri.com'], strict: true, says: ['evri', 'hermes'] },
  { name: 'Parcelforce', kind: 'courier', keywords: ['parcelforce'], domains: ['parcelforce.com'], says: ['parcelforce'] },
  { name: 'DPD', kind: 'courier', keywords: ['dpd'], domains: ['dpd.co.uk', 'dpd.com', 'dpdlocal.co.uk'], strict: true, country: true, says: ['dpd'] },
  { name: 'Canada Post', kind: 'courier', keywords: ['canadapost', 'postescanada'], domains: ['canadapost-postescanada.ca', 'canadapost.ca'], says: ['canada post', 'canadapost'] },
  { name: 'Purolator', kind: 'courier', keywords: ['purolator'], domains: ['purolator.com'], says: ['purolator'] },
  { name: 'Australia Post', kind: 'courier', keywords: ['auspost', 'australiapost'], domains: ['auspost.com.au'], says: ['australia post', 'auspost', 'aus post'] },
  { name: 'India Post', kind: 'courier', keywords: ['indiapost'], domains: ['indiapost.gov.in'], says: ['india post', 'indiapost', 'speed post'] },
  // Tax and government
  { name: 'IRS', kind: 'tax', keywords: ['irs'], domains: ['irs.gov'], strict: true, says: ['internal revenue service'], SAYS: ['IRS'] },
  { name: 'HMRC', kind: 'tax', keywords: ['hmrc'], domains: ['gov.uk'], strict: true, says: ['hmrc', 'hm revenue'] },
  { name: 'DVLA', kind: 'government', keywords: ['dvla'], domains: ['gov.uk'], strict: true, says: ['dvla'] },
  { name: 'GOV.UK', kind: 'government', keywords: ['govuk'], domains: ['gov.uk'], says: ['gov.uk', 'dwp', 'department for work and pensions', 'home office'] },
  { name: 'Canada Revenue Agency (CRA)', kind: 'tax', keywords: ['cra', 'craarc'], domains: ['canada.ca', 'gc.ca'], strict: true, says: ['canada revenue agency', 'revenue canada'], SAYS: ['CRA', 'ARC'] },
  { name: 'Service Canada', kind: 'government', keywords: ['servicecanada'], domains: ['canada.ca', 'gc.ca'], says: ['service canada'] },
  { name: 'Australian Taxation Office (ATO)', kind: 'tax', keywords: ['ato', 'mygov'], domains: ['ato.gov.au', 'my.gov.au', 'gov.au'], strict: true, says: ['australian taxation office', 'mygov'], SAYS: ['ATO'] },
  { name: 'Services Australia', kind: 'government', keywords: ['centrelink', 'servicesaustralia'], domains: ['servicesaustralia.gov.au', 'my.gov.au', 'gov.au'], says: ['services australia', 'centrelink', 'medicare'] },
  { name: 'Income Tax Department', kind: 'tax', keywords: ['incometax', 'incometaxindia'], domains: ['incometax.gov.in', 'gov.in'], says: ['income tax department', 'income tax dept'] },
  { name: 'Social Security Administration', kind: 'government', keywords: ['ssa'], domains: ['ssa.gov'], strict: true, says: ['social security administration'], SAYS: ['SSA'] },
  { name: 'Medicare (US)', kind: 'government', keywords: ['medicare'], domains: ['medicare.gov'], says: [] },
  // Tolls
  { name: 'E-ZPass', kind: 'toll', keywords: ['ezpass', 'e-zpass'], domains: ['e-zpassny.com', 'ezpassnj.com', 'e-zpassiag.com', 'ezpassva.com', 'ezpassmd.com', 'paturnpike.com'], says: ['e-zpass', 'ezpass', 'e zpass', 'ez pass'] },
  { name: 'FasTrak', kind: 'toll', keywords: ['fastrak'], domains: ['bayareafastrak.org', 'thetollroads.com'], says: ['fastrak'] },
  { name: 'SunPass', kind: 'toll', keywords: ['sunpass'], domains: ['sunpass.com'], says: ['sunpass'] },
  { name: 'Linkt', kind: 'toll', keywords: ['linkt'], domains: ['linkt.com.au'], strict: true, says: ['linkt'] },
  { name: 'FASTag', kind: 'toll', keywords: ['fastag'], domains: ['npci.org.in', 'ihmcl.co.in'], says: ['fastag'] },
  { name: 'Dart Charge', kind: 'toll', keywords: ['dartcharge'], domains: ['gov.uk'], says: ['dart charge', 'dartford crossing'] },
  { name: 'Transport for London', kind: 'toll', keywords: ['tfl'], domains: ['tfl.gov.uk'], strict: true, says: ['transport for london', 'ulez', 'congestion charge'], SAYS: ['TfL', 'TFL'] },
  // Telecoms and utilities
  { name: 'BT', kind: 'telecom', keywords: ['bt'], domains: ['bt.com'], strict: true, SAYS: ['BT'] },
  { name: 'EE', kind: 'telecom', keywords: ['ee'], domains: ['ee.co.uk'], strict: true, SAYS: ['EE'] },
  { name: 'Vodafone', kind: 'telecom', keywords: ['vodafone'], domains: ['vodafone.co.uk', 'vodafone.com', 'vodafone.com.au', 'vodafone.in'], says: ['vodafone'] },
  { name: 'Telstra', kind: 'telecom', keywords: ['telstra'], domains: ['telstra.com.au', 'telstra.com'], says: ['telstra'] },
  { name: 'Optus', kind: 'telecom', keywords: ['optus'], domains: ['optus.com.au'], says: ['optus'] },
  { name: 'Jio', kind: 'telecom', keywords: ['jio'], domains: ['jio.com'], strict: true, SAYS: ['Jio', 'JIO'] },
  { name: 'Airtel', kind: 'telecom', keywords: ['airtel'], domains: ['airtel.in', 'airtel.com'], says: ['airtel'] },
  { name: 'Verizon', kind: 'telecom', keywords: ['verizon'], domains: ['verizon.com', 'verizonwireless.com'], says: ['verizon'] },
  { name: 'AT&T', kind: 'telecom', keywords: ['att'], domains: ['att.com'], strict: true, says: ['at&t'] },
  { name: 'T-Mobile', kind: 'telecom', keywords: ['tmobile', 't-mobile'], domains: ['t-mobile.com'], says: ['t-mobile', 'tmobile'] },
  { name: 'Rogers', kind: 'telecom', keywords: ['rogers'], domains: ['rogers.com'], strict: true, SAYS: ['Rogers'] },
  { name: 'Bell', kind: 'telecom', keywords: ['bell'], domains: ['bell.ca'], strict: true, says: ['bell canada'] },
  { name: 'British Gas', kind: 'utility', keywords: ['britishgas'], domains: ['britishgas.co.uk'], says: ['british gas'] },
  { name: 'Octopus Energy', kind: 'utility', keywords: ['octopusenergy'], domains: ['octopus.energy'], says: ['octopus energy'] },
  { name: 'Hydro One', kind: 'utility', keywords: ['hydroone'], domains: ['hydroone.com'], says: ['hydro one'] },
  { name: 'AGL', kind: 'utility', keywords: ['agl'], domains: ['agl.com.au'], strict: true, SAYS: ['AGL'] },
  // Social, crypto and other
  { name: 'Meta / Facebook', kind: 'social', keywords: ['facebook', 'meta', 'instagram', 'messenger'], domains: ['facebook.com', 'fb.com', 'fb.me', 'meta.com', 'instagram.com', 'messenger.com', 'facebookmail.com', 'fbcdn.net', 'metastatus.com'], strict: true, says: ['facebook', 'instagram', 'meta support'] },
  { name: 'WhatsApp', kind: 'social', keywords: ['whatsapp'], domains: ['whatsapp.com', 'whatsapp.net', 'wa.me'], says: [] },
  { name: 'Coinbase', kind: 'crypto', keywords: ['coinbase'], domains: ['coinbase.com'], says: ['coinbase'] },
  { name: 'MetaMask', kind: 'crypto', keywords: ['metamask'], domains: ['metamask.io'], says: ['metamask'] },
  { name: 'Binance', kind: 'crypto', keywords: ['binance'], domains: ['binance.com', 'binance.us'], says: ['binance'] },
  { name: 'Ledger', kind: 'crypto', keywords: ['ledger'], domains: ['ledger.com'], strict: true, says: ['ledger live'] },
  { name: 'DocuSign', kind: 'other', keywords: ['docusign'], domains: ['docusign.com', 'docusign.net'], says: ['docusign'] },
  { name: 'Dropbox', kind: 'tech', keywords: ['dropbox'], domains: ['dropbox.com', 'db.tt'], says: ['dropbox'] },
  { name: 'Adobe', kind: 'tech', keywords: ['adobe'], domains: ['adobe.com', 'adobe.io'], strict: true, says: ['adobe'] },
  { name: 'Steam', kind: 'tech', keywords: ['steam', 'steamcommunity', 'steampowered'], domains: ['steampowered.com', 'steamcommunity.com', 'steamstatic.com', 'steam.tv', 's.team'], strict: true, says: ['steam support', 'steam account'] },
  { name: 'Discord', kind: 'social', keywords: ['discord'], domains: ['discord.com', 'discord.gg', 'discordapp.com', 'discord.media'], says: ['discord'] },
  { name: 'Roblox', kind: 'tech', keywords: ['roblox'], domains: ['roblox.com'], says: ['roblox'] },
  { name: 'LinkedIn', kind: 'social', keywords: ['linkedin'], domains: ['linkedin.com', 'lnkd.in'], says: ['linkedin'] },
  { name: 'X / Twitter', kind: 'social', keywords: ['twitter'], domains: ['twitter.com', 'x.com', 't.co'], says: ['twitter'] },
  { name: 'eBay', kind: 'shop', keywords: ['ebay'], domains: ['ebay.com'], strict: true, country: true, says: ['ebay'] },
  { name: 'Walmart', kind: 'shop', keywords: ['walmart'], domains: ['walmart.com'], says: ['walmart'] },
  { name: 'Flipkart', kind: 'shop', keywords: ['flipkart'], domains: ['flipkart.com'], says: ['flipkart'] },
  { name: 'Venmo', kind: 'payment', keywords: ['venmo'], domains: ['venmo.com'], says: [] },
  { name: 'Cash App', kind: 'payment', keywords: ['cashapp'], domains: ['cash.app', 'cash.me', 'square.com'], says: [] },
  { name: 'Zelle', kind: 'payment', keywords: ['zelle'], domains: ['zellepay.com', 'zelle.com'], strict: true, says: [] },
  { name: 'Spotify', kind: 'tech', keywords: ['spotify'], domains: ['spotify.com', 'spoti.fi'], says: ['spotify'] },
];

/** The labels of a brand's official domains, e.g. "paypal", "steamcommunity". */
export function officialLabels(brand: Brand): string[] {
  const set = new Set<string>();
  for (const d of brand.domains) {
    const first = d.split('.')[0];
    if (first && first.length >= 3 && d.includes('.')) set.add(first);
  }
  return [...set];
}
