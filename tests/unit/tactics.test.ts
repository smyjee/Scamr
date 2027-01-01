import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/core/analyze';
import type { FindingId } from '../../src/core/types';

const ids = (text: string, region?: 'UK' | 'US' | 'CA' | 'AU' | 'IN' | 'EU') => analyze(text, { region }).findings.map((f) => f.id);

// One minimal example per check, and one near-miss that must not fire.
const CHECKS: Array<[FindingId, string, string]> = [
  ['share-code', 'Please send me the 6 digit code you just received.', 'Your login code is 118822.'],
  ['remote-access', 'Download AnyDesk so our technician can connect.', 'I use a desk by the window.'],
  ['secrecy', "Don't tell your bank about this transfer.", 'Tell your bank if you lose your card.'],
  ['threat', 'A warrant for your arrest will be issued.', 'The meeting was arrested by the rain.'.replace('arrested', 'delayed')],
  ['too-good', 'Guaranteed returns of 20% every week!', 'Returns are accepted within 30 days.'],
  ['move-app', 'Message our manager on Telegram to continue.', 'I read it in a telegram from 1912.'],
  ['urgency', 'Act now, this offer expires today.', 'No rush at all.'],
  ['authority', 'This is detective Brown from the police.', 'This is Brown from the office.'],
  ['emotional', 'Please help, I am stranded and scared.', 'Had a nice walk today.'],
  ['personal-details', 'Reply with your date of birth and card number.', 'Reply with your favourite colour.'],
  ['safe-account-transfer', 'Move your savings to a safe account today.', 'Your savings account statement is ready.'],
  ['gift-card', 'Pay the fine with Google Play gift cards.', 'Thanks for the lovely card.'],
  ['crypto-payment', 'Pay the fee in Bitcoin at a Bitcoin ATM.', 'Bitcoin was in the news again.'],
  ['crypto-wallet', 'Send it to 0x52908400098527886E0F7030069857D2E4169EE7', 'Call me on 0207 946 0000.'],
  ['release-fee', 'Pay a small release fee of £1.99 to receive your parcel.', 'The parcel fee was included in the price.'],
  ['payment-app', 'Send it by Zelle please.', 'Send it by post please.'],
  ['bank-details', 'Sort code 12-34-56, account number 12345678.', 'Room 12, floor 3.'],
  ['freemail-company', 'Customer service team: email claims.dept@yahoo.com', 'Email me at sam.jones@yahoo.com about the party.'],
  ['premium-rate', 'Call 09012 345678 now.', 'Call 020 7946 0000 now.'],
  ['reply-bait', 'Reply YES to claim your reward.', 'Let me know what you think.'],
  ['link-shortener', 'Details: bit.ly/3abcDEF', 'Details: bbc.co.uk/news'],
  ['link-risky-tld', 'Visit account-help.top', 'Visit account-help.co.uk'],
  ['link-ip', 'Login at http://203.0.113.5/login', 'The IP rating is 203.'],
  ['link-userinfo', 'Go to https://paypal.com@198.51.100.2/', 'Email support@example.com'],
  ['link-lookalike', 'Verify at paypa1-security.com', 'Pay at paypal.com'],
  ['link-dangerous-scheme', 'Open data:text/html;base64,PHNjcmlwdD4= now', 'My data: 5GB left.'],
  ['obfuscated-brand', 'Your Amaz0n order is ready', 'Your Amazon order is ready'],
  ['shouting', 'YOUR ACCOUNT WILL BE CLOSED TODAY UNLESS YOU RESPOND', 'Your account statement is ready.'],
];

describe('each check fires on a minimal example and not on a near miss', () => {
  it.each(CHECKS)('%s', (id, yes, no) => {
    expect(ids(yes), yes).toContain(id);
    expect(ids(no), no).not.toContain(id);
  });
});

describe('phone numbers', () => {
  it('an international number is flagged relative to the reader region', () => {
    expect(ids('Call +44 20 7946 0000', 'US')).toContain('intl-number');
    expect(ids('Call +44 20 7946 0000', 'UK')).not.toContain('intl-number');
  });
  it('Caribbean one-ring +1 numbers are premium-rate', () => {
    expect(ids('Call back +1 876 555 0199 to claim')).toContain('premium-rate');
  });
  it('codes, references and prices are not phone numbers', () => {
    const r = analyze('Order ref 12345678901, code 99887766, total £1,234,567');
    expect(r.phones).toHaveLength(0);
  });
});

describe('text tricks', () => {
  it('finds look-alike letters in a brand name', () => {
    const f = analyze('Pаypal: verify now').findings.find((x) => x.id === 'homoglyph');
    expect(f?.technical).toContain('reads as "paypal"');
  });
  it('finds zero-width characters inside words but not emoji joiners', () => {
    const zw = String.fromCodePoint(0x200b);
    expect(ids(`Pay${zw}Pal account`)).toContain('invisible-chars');
    const family = ['👩', '👩', '👧'].join(String.fromCodePoint(0x200d));
    expect(ids(`Family photo ${family} tonight`)).not.toContain('invisible-chars');
  });
  it('finds right-to-left override characters anywhere', () => {
    expect(ids(`invoice${String.fromCodePoint(0x202e)}fdp.exe`)).toContain('invisible-chars');
  });
  it('reads spaced-out brand names', () => {
    expect(ids('Your P.a.y.P.a.l account is locked')).toContain('obfuscated-brand');
  });
});
