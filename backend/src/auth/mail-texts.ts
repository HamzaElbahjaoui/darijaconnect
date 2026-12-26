// Textes des emails, dans la langue choisie par la personne. « {} » est remplacé par une valeur.
export type MailLang = 'fr' | 'ar' | 'en';
export const MAIL_LANGS: MailLang[] = ['fr', 'ar', 'en'];

export interface MailText {
  subject: string;
  title: string;
  lines: string[];
  list?: string[];
  after?: string[];
  button?: { label: string; path: string };
}

export type CodeKind = 'activate' | 'reset' | 'change';
export type Notice = 'welcome' | 'security' | 'password' | 'moved' | 'deleted' | 'removed';

export const LAYOUT: Record<MailLang, { legal: string; place: string; unsubscribe: string }> = {
  fr: { place: 'DarijaConnect, Rabat, Maroc', legal: 'Prototype académique, sans lien avec une administration.', unsubscribe: 'Se désabonner des nouvelles' },
  ar: { place: 'DarijaConnect، الرباط، المغرب', legal: 'نموذج أكاديمي، ما عندو علاقة بحتى إدارة.', unsubscribe: 'حبس الاشتراك فالجديد' },
  en: { place: 'DarijaConnect, Rabat, Morocco', legal: 'Student prototype, not linked to any public authority.', unsubscribe: 'Unsubscribe from updates' },
};

const CODE_END: Record<MailLang, string[]> = {
  fr: [
    'Il est valable 10 minutes et ne sert qu’une fois. Ne le donnez à personne.',
    'Si vous n’avez rien demandé, ignorez ce message : sans le code, rien ne change.',
  ],
  ar: ['الكود صالح 10 دقايق وكيخدم مرة وحدة. ما تعطيه لحتى واحد.', 'إلا ما طلبتي والو، ما تديهاش فهاد الميساج: بلا الكود، ما كيتبدل والو.'],
  en: ['It is valid for 10 minutes and works once. Don’t give it to anyone.', 'If you didn’t ask for this, ignore this message: without the code, nothing changes.'],
};

const CODES: Record<CodeKind, Record<MailLang, MailText>> = {
  activate: {
    fr: { subject: '{} : activez votre compte DarijaConnect', title: 'Activez votre compte', lines: ['Entrez ce code sur DarijaConnect pour confirmer votre adresse et terminer votre inscription.'] },
    ar: { subject: '{} : فعّل الحساب ديالك فDarijaConnect', title: 'فعّل الحساب ديالك', lines: ['دخل هاد الكود فDarijaConnect باش تأكد الإيميل ديالك وتكمل التسجيل.'] },
    en: { subject: '{}: activate your DarijaConnect account', title: 'Activate your account', lines: ['Enter this code on DarijaConnect to confirm your address and finish signing up.'] },
  },
  reset: {
    fr: { subject: '{} : choisissez votre mot de passe', title: 'Choisissez votre mot de passe', lines: ['Cette adresse a déjà un compte DarijaConnect. Entrez ce code pour lui donner un nouveau mot de passe.'] },
    ar: { subject: '{} : ختار المودباس ديالك', title: 'ختار المودباس ديالك', lines: ['هاد الإيميل عندو حساب فDarijaConnect من قبل. دخل هاد الكود باش تختار مودباس جديد.'] },
    en: { subject: '{}: choose your password', title: 'Choose your password', lines: ['This address already has a DarijaConnect account. Enter this code to give it a new password.'] },
  },
  change: {
    fr: { subject: '{} : confirmez votre nouvelle adresse', title: 'Confirmez votre nouvelle adresse', lines: ['Entrez ce code dans « Mon compte » pour utiliser cette adresse sur DarijaConnect.'] },
    ar: { subject: '{} : أكد الإيميل الجديد ديالك', title: 'أكد الإيميل الجديد ديالك', lines: ['دخل هاد الكود ف«حسابي» باش تستعمل هاد الإيميل فDarijaConnect.'] },
    en: { subject: '{}: confirm your new address', title: 'Confirm your new address', lines: ['Enter this code in “My account” to use this address on DarijaConnect.'] },
  },
};

const NOTICES: Record<Notice, Record<MailLang, MailText>> = {
  welcome: {
    fr: {
      subject: 'Bienvenue sur DarijaConnect : voici Bellarj',
      title: 'Bienvenue{} ! Moi, c’est Bellarj.',
      lines: [
        'Je suis la cigogne qui répond à vos questions sur les services publics marocains, avec le lien de la page officielle. Votre compte est actif.',
        'Posez-moi vos questions en darija, en arabe, en français ou en anglais, par écrit ou à voix haute. Par exemple :',
      ],
      list: ['Que faut-il pour renouveler un passeport ?', 'chhal taman dyal lbitaqa lwataniya ?', 'كيفاش نجدد البيرمي ديالي؟'],
      after: [
        'Vos discussions sont gardées, chiffrées, et l’application ne les montre qu’à votre compte.',
        'N’écrivez jamais de numéro de CIN ni d’information personnelle dans le chat.',
      ],
      button: { label: 'Discuter avec Bellarj', path: '/chat' },
    },
    ar: {
      subject: 'مرحبا بيك فDarijaConnect: ها هو بلارج',
      title: 'مرحبا بيك{}! أنا بلارج.',
      lines: [
        'أنا البلارج اللي كيجاوبك على الأسئلة ديالك على الخدمات العمومية فالمغرب، ومعاه الرابط ديال الصفحة الرسمية. الحساب ديالك خدام.',
        'سوّلني بالدارجة، بالعربية، بالفرنسية ولا بالإنجليزية، بالكتابة ولا بالصوت. مثلا:',
      ],
      list: ['شنو خاصني باش نجدد الباسبور؟', 'chhal taman dyal lbitaqa lwataniya ?', 'كيفاش نجدد البيرمي ديالي؟'],
      after: ['المحادثات ديالك كيتسجلو مشفرين، والتطبيق كيوريهم غير للحساب ديالك.', 'عمرك ما تكتب رقم لاكارط ولا شي معلومة شخصية فالشات.'],
      button: { label: 'هضر مع بلارج', path: '/chat' },
    },
    en: {
      subject: 'Welcome to DarijaConnect: meet Bellarj',
      title: 'Welcome{}! I’m Bellarj.',
      lines: [
        'I’m the stork who answers your questions about public services in Morocco, with the link to the official page. Your account is active.',
        'Ask me in Darija, Arabic, French or English, by typing or out loud. For example:',
      ],
      list: ['What do I need to renew a passport?', 'chhal taman dyal lbitaqa lwataniya ?', 'كيفاش نجدد البيرمي ديالي؟'],
      after: ['Your chats are saved, encrypted, and the app shows them only to your account.', 'Never type an ID number or any personal information in the chat.'],
      button: { label: 'Chat with Bellarj', path: '/chat' },
    },
  },
  security: {
    fr: {
      subject: 'Nouvelle connexion à votre compte DarijaConnect',
      title: 'Nouvelle connexion',
      lines: [
        'Votre compte vient d’être ouvert depuis un nouveau navigateur, le {} (heure du Maroc).',
        'Si c’est vous, vous n’avez rien à faire.',
        'Sinon, ouvrez votre compte, changez votre mot de passe et choisissez « Déconnecter tous les appareils ».',
      ],
      button: { label: 'Vérifier mon compte', path: '/connexion' },
    },
    ar: {
      subject: 'دخول جديد للحساب ديالك فDarijaConnect',
      title: 'دخول جديد للحساب',
      lines: ['الحساب ديالك يالاه تفتح من متصفح جديد، نهار {} (توقيت المغرب).', 'إلا كنتي نتا، ما خاصك تدير والو.', 'إلا ماشي نتا، دخل للحساب، بدّل المودباس، وختار «خرج من كاع الأجهزة».'],
      button: { label: 'شوف الحساب ديالي', path: '/connexion' },
    },
    en: {
      subject: 'New sign-in to your DarijaConnect account',
      title: 'New sign-in',
      lines: ['Your account was just opened from a new browser, on {} (Morocco time).', 'If this was you, there is nothing to do.', 'If not, open your account, change your password and choose “Sign out on all devices”.'],
      button: { label: 'Check my account', path: '/connexion' },
    },
  },
  password: {
    fr: {
      subject: 'Le mot de passe de votre compte DarijaConnect a changé',
      title: 'Mot de passe changé',
      lines: ['Votre nouveau mot de passe est actif. Les autres appareils sont déconnectés.', 'Si ce n’était pas vous, choisissez « Mot de passe oublié » sur la page de connexion, puis sécurisez votre boîte email.'],
      button: { label: 'Ouvrir mon compte', path: '/connexion' },
    },
    ar: {
      subject: 'المودباس ديال الحساب ديالك تبدل',
      title: 'المودباس تبدل',
      lines: ['المودباس الجديد خدام دابا، والأجهزة الأخرى خرجو من الحساب.', 'إلا ماشي نتا، ختار «نسيت المودباس» فصفحة الدخول، ومن بعد أمّن الإيميل ديالك.'],
      button: { label: 'حل الحساب ديالي', path: '/connexion' },
    },
    en: {
      subject: 'Your DarijaConnect password has changed',
      title: 'Password changed',
      lines: ['Your new password is active. Other devices have been signed out.', 'If this wasn’t you, choose “Forgot password” on the sign-in page, then secure your mailbox.'],
      button: { label: 'Open my account', path: '/connexion' },
    },
  },
  moved: {
    fr: {
      subject: 'L’adresse de votre compte DarijaConnect a changé',
      title: 'Adresse changée',
      lines: ['Votre compte utilise maintenant une autre adresse email. Celle-ci ne permet plus de s’y connecter.', 'Si ce n’était pas vous, écrivez-nous vite depuis la page de contact, puis sécurisez votre boîte email.'],
      button: { label: 'Nous écrire', path: '/#contact' },
    },
    ar: {
      subject: 'الإيميل ديال الحساب ديالك تبدل',
      title: 'الإيميل تبدل',
      lines: ['الحساب ديالك ولا كيستعمل إيميل آخر. هاد الإيميل ما بقاش كيدخل ليه.', 'إلا ماشي نتا، كتب لينا دغيا من صفحة التواصل، ومن بعد أمّن الإيميل ديالك.'],
      button: { label: 'كتب لينا', path: '/#contact' },
    },
    en: {
      subject: 'Your DarijaConnect address has changed',
      title: 'Address changed',
      lines: ['Your account now uses another email address. This one can no longer sign in.', 'If this wasn’t you, write to us quickly from the contact page, then secure your mailbox.'],
      button: { label: 'Write to us', path: '/#contact' },
    },
  },
  deleted: {
    fr: {
      subject: 'Votre compte DarijaConnect est supprimé',
      title: 'Compte supprimé',
      lines: ['Votre compte et vos discussions ont été supprimés, comme demandé.', 'Si ce n’était pas vous, sécurisez votre boîte email : la suppression demande d’être connecté.'],
    },
    ar: {
      subject: 'الحساب ديالك فDarijaConnect تمسح',
      title: 'الحساب تمسح',
      lines: ['الحساب والمحادثات ديالك تمسحو، كيف طلبتي.', 'إلا ماشي نتا، أمّن الإيميل ديالك: المسح خاصو يكون الواحد داخل للحساب.'],
    },
    en: {
      subject: 'Your DarijaConnect account is deleted',
      title: 'Account deleted',
      lines: ['Your account and chats have been deleted, as requested.', 'If this wasn’t you, secure your mailbox: deleting requires being signed in.'],
    },
  },
  removed: {
    fr: {
      subject: 'Votre compte DarijaConnect a été supprimé',
      title: 'Compte supprimé',
      lines: ['L’équipe DarijaConnect a supprimé votre compte et vos discussions.', 'Si vous pensez que c’est une erreur, écrivez-nous depuis la page de contact.'],
      button: { label: 'Nous écrire', path: '/#contact' },
    },
    ar: {
      subject: 'الحساب ديالك فDarijaConnect تمسح',
      title: 'الحساب تمسح',
      lines: ['الفريق ديال DarijaConnect مسح الحساب والمحادثات ديالك.', 'إلا كان هادشي غلط، كتب لينا من صفحة التواصل.'],
      button: { label: 'كتب لينا', path: '/#contact' },
    },
    en: {
      subject: 'Your DarijaConnect account was deleted',
      title: 'Account deleted',
      lines: ['The DarijaConnect team deleted your account and chats.', 'If you think this is a mistake, write to us from the contact page.'],
      button: { label: 'Write to us', path: '/#contact' },
    },
  },
};

const LOCALE: Record<MailLang, string> = { fr: 'fr-FR', ar: 'ar-MA', en: 'en-GB' };

const fill = (text: MailText, value: string): MailText => ({
  ...text,
  subject: text.subject.replace('{}', () => value),
  title: text.title.replace('{}', () => value),
  lines: text.lines.map((line) => line.replace('{}', () => value)),
});

export function codeText(kind: CodeKind, lang: MailLang, code: string): MailText {
  const text = fill(CODES[kind][lang], code);
  return { ...text, lines: [...text.lines, ...CODE_END[lang]] };
}

export function noticeText(kind: Notice, lang: MailLang, name = ''): MailText {
  if (kind === 'security') {
    const date = new Date().toLocaleString(LOCALE[lang], { timeZone: 'Africa/Casablanca', dateStyle: 'long', timeStyle: 'short' });
    return fill(NOTICES.security[lang], date);
  }
  return fill(NOTICES[kind][lang], name && ` ${name}`);
}
