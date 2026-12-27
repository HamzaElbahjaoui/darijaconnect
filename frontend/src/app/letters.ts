// Modèles de nouvelles prêts à envoyer, dans les trois langues des emails.
// L'image de chacun est dans public/modeles/<id>-<langue>.jpg.
export type Lang = 'fr' | 'ar' | 'en';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'الدارجة / العربية' },
  { id: 'en', label: 'English' },
];

export interface Draft {
  subject: string;
  text: string;
  buttonLabel: string;
  // JPEG en base64.
  image: string;
}

export interface Letter {
  id: string;
  name: string;
  versions: Record<Lang, Omit<Draft, 'image'>>;
}

export const LETTERS: Letter[] = [
  {
    id: 'voix',
    name: 'Parler à Bellarj',
    versions: {
      fr: {
        subject: 'Parlez à Bellarj, il vous répond à voix haute',
        text: `Vous préférez parler plutôt qu’écrire ? Ouvrez le chat, touchez « Parler » et posez votre question en darija.

Bellarj cherche dans les pages officielles et vous répond à voix haute. La réponse reste écrite dans le chat, avec le lien de sa source.

Ne dites jamais votre numéro de CIN : Bellarj n’en a pas besoin.`,
        buttonLabel: 'Parler à Bellarj',
      },
      ar: {
        subject: 'هضر مع بلارج، غادي يجاوبك بالصوت',
        text: `كتفضل تهضر على ما تكتب؟ حل الشات، ورك على «هضر»، وسوّل بالدارجة.

بلارج كيقلب فالصفحات الرسمية وكيجاوبك بالصوت. الجواب كيبقى مكتوب فالشات، ومعاه الرابط ديال المصدر.

عمرك ما تقول رقم لاكارط ديالك: بلارج ما محتاجوش.`,
        buttonLabel: 'هضر مع بلارج',
      },
      en: {
        subject: 'Talk to Bellarj, he answers out loud',
        text: `Would you rather talk than type? Open the chat, tap “Talk” and ask your question in Darija.

Bellarj searches official pages and answers out loud. The answer stays written in the chat, with a link to its source.

Never say your ID card number: Bellarj doesn’t need it.`,
        buttonLabel: 'Talk to Bellarj',
      },
    },
  },
  {
    id: 'services',
    name: 'Les services',
    versions: {
      fr: {
        subject: 'Passeport, carte nationale, permis : demandez à Bellarj',
        text: `Quelles pièces apporter ? Combien ça coûte ? Où aller ? Bellarj répond à partir de pages officielles sur le passeport, la carte nationale, le permis de conduire, le train, le tramway et l’autoroute.

Chaque réponse sourcée donne le lien de la page, pour vérifier avant de vous déplacer.

Pour les autres services, il vous indique le site officiel.`,
        buttonLabel: 'Poser ma question',
      },
      ar: {
        subject: 'الباسبور، لاكارط، البيرمي: سوّل بلارج',
        text: `شنو الوراق اللي خاصك؟ شحال الثمن؟ فين تمشي؟ بلارج كيجاوبك من صفحات رسمية على الباسبور، البطاقة الوطنية، البيرمي، التران، الترامواي ولوطوروت.

كل جواب عندو مصدر كيعطيك الرابط ديال الصفحة، باش تأكد قبل ما تمشي.

وإلا كانت خدمة أخرى، كيوريك الموقع الرسمي ديالها.`,
        buttonLabel: 'سوّل دابا',
      },
      en: {
        subject: 'Passport, ID card, driving licence: ask Bellarj',
        text: `Which documents do you need? How much does it cost? Where do you go? Bellarj answers from official pages about passports, ID cards, driving licences, trains, trams and motorways.

Every sourced answer links to its page, so you can check before you travel.

For other services, he points you to the official website.`,
        buttonLabel: 'Ask my question',
      },
    },
  },
  {
    id: 'partage',
    name: 'À partager en famille',
    versions: {
      fr: {
        subject: 'Un proche a une démarche à faire ? Présentez-lui Bellarj',
        text: `Un parent qui renouvelle sa carte nationale, un cousin qui prépare son passeport ? Bellarj peut les aider, en darija, en arabe, en français ou en anglais.

C’est gratuit, et le chat marche sans compte : il suffit d’ouvrir DarijaConnect et de poser sa question.

Transférez-leur simplement cet email.`,
        buttonLabel: 'Découvrir le chat',
      },
      ar: {
        subject: 'شي واحد من العائلة عندو شي وراق؟ عرّفو على بلارج',
        text: `الوالد باغي يجدد لاكارط، ولا ولد عمك كيوجد الباسبور؟ بلارج يقدر يعاونهم بالدارجة، بالعربية، بالفرنسية ولا بالإنجليزية.

فابور، والشات خدام بلا حساب: غير يحلو DarijaConnect ويسوّلو.

صيفط ليهم هاد الإيميل، وصافي.`,
        buttonLabel: 'شوف الشات',
      },
      en: {
        subject: 'Someone in your family has paperwork to do? Introduce Bellarj',
        text: `A parent renewing their ID card, a cousin preparing a passport? Bellarj can help them in Darija, Arabic, French or English.

It’s free, and the chat works without an account: just open DarijaConnect and ask.

Simply forward them this email.`,
        buttonLabel: 'Discover the chat',
      },
    },
  },
];
