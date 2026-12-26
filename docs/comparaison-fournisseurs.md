# Comparaison des modèles avec les sources du chat

9 questions. Les critères sont vérifiés automatiquement ; la qualité de la darija est à juger par l'équipe.

| Modèle | Score /36 | Bonne langue ou écriture | Vraie darija | Faits attendus | Sources bien utilisées | Échecs (quota compris) | Médiane (ms) | Max (ms) |
|---|---|---|---|---|---|---|---|---|
| gemini:gemini-3.1-flash-lite | 32 | 9/9 | 8/9 | 8/9 | 7/9 | 0 | 1226 | 3639 |
| groq:openai/gpt-oss-120b | 31 | 9/9 | 8/9 | 7/9 | 7/9 | 0 | 735 | 888 |
| gemini:gemini-3-flash-preview | 28 | 7/9 | 7/9 | 7/9 | 7/9 | 2 | 2086 | 2795 |
| groq:qwen/qwen3.8-27b | 27 | 7/9 | 6/9 | 7/9 | 7/9 | 1 | 815 | 845 |
| gemini:gemma-4-26b-a4b-it | 7 | 2/9 | 1/9 | 2/9 | 2/9 | 7 | 2808 | 2808 |
| gemini:gemma-4-31b-it | 0 | 0/9 | 0/9 | 0/9 | 0/9 | 9 | - | - |
| groq:allam-2-7b | 0 | 0/9 | 0/9 | 0/9 | 0/9 | 9 | - | - |

Limites gratuites constatées : Gemini 3 Flash 20 questions par jour ; GPT-OSS et Qwen 100 par jour et 8 000 jetons par minute.
Par défaut : Gemini 3.1 Flash-Lite. Secours : GPT-OSS 120B.

Mistral : non évalué, son API n'est plus comprise dans l'offre gratuite (erreur 402). Gemma 4 : service gratuit surchargé pendant l'essai.

## شحال الثمن ديال البطاقة الوطنية؟

**gemini:gemini-3.1-flash-lite** (2184 ms, manqué : darija)

> واجبات التمبر للبطاقة الوطنية هي 75 درهم للأشخاص البالغين والقاصرين الذين يبلغون 12 سنة فما فوق، و50 درهم للقاصرين الذين تقل أعمارهم عن 12 سنة.

**gemini:gemini-3-flash-preview** (1243 ms)

> الواجبات ديال التمبر للبطاقة الوطنية هي 75 درهم بالنسبة للناس البالغين والقاصرين اللي عندهم 12 عام لفوق. أما بالنسبة للقاصرين اللي قل من 12 عام، الثمن هو 50 درهم.

**gemini:gemma-4-26b-a4b-it** (2204 ms, manqué : darija)

> واجبات التمبر بالنسبة للناس الكبار وللقاصرين اللي عندهم 12 سنة لفوق هي 75 درهم، وبالنسبة للقاصرين اللي قل من 12 سنة، الثمن هو 50 درهم.

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 503

**groq:openai/gpt-oss-120b** (612 ms, manqué : darija)

> الثمن هو 75 درهم للبالغين (ومن عند 12 سنة فصاعداً) و50 درهم للولاد اللي أقل من 12 سنة.

**groq:qwen/qwen3.8-27b** (758 ms)

> ثمن الأتاريب (التمبر) ديال البطاقة الوطنية هو 75 درهم للشخص الكبير أو للقاصر اللي عمره 12 سنة كاملة فأكثر، و50 دره لقاصر اللي عمره أقل من 12 سنة.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## شنو خاصني باش نصاوب لاكارط ناسيونال أول مرة؟

**gemini:gemini-3.1-flash-lite** (3639 ms)

> باش تصاوب البطاقة الوطنية لأول مرة، خاصك تقدم شهادة الإقامة، 4 صور تعريفية حديثة مطابقة للمعايير، ونسخة من صفحة الدفتر العائلي أو رسم الولادة (ما يفوتوش 3 شهور). واجبات التمبر هي 75 درهم للي عندهم 12 عام لفوق، و50 درهم للي قل من 12 عام. ضروري دير طلب مسبق عبر الإنترنت، تأخذ موعد، وتمشي للمركز نتاع السكنى ديالك، مع العلم أن القاصر خاصو يحضر ويرافقه النائب الشرعي ديالو.

**gemini:gemini-3-flash-preview** (2570 ms)

> باش تصاوب لاكارط ناسيونال أول مرة خاصك شهادة الإقامة (من الأمن الوطني فالمدينة ولا الدرك الملكي فالبادية)، و4 دالتصاور صغار حديثة، وواجبات التمبر (75 درهم للبالغين و50 درهم للصغار قل من 12 عام). خاصك أيضا نسخة من الدفتر العائلي ولا رسم الولادة (عقد الازدياد)، وتدير الطلب المسبق وتشد الموعد فالسيت cnie.ma قبل ما تمشي لمركز الإيداع.

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 503

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 503

**groq:openai/gpt-oss-120b** (831 ms)

> باش تصاوب البطاقة الوطنية لأول مرة، خاصك تجيب: شهادة السكن (من الأمن الوطني فالمدينة ولا من الدرك القروي فالقرية ولا من السلطة المحلية)، ربعة تصاور حديثة ما تفوتش 6 شهور، نسخة مصورة من صفحة دفتر العائلة ولا سجل الحالة المدنية ولا رسم الولادة (ما تكونش قدّام 3 شهور وباللاتيني والعربي)، وتدفع 75 درهم للبالغين ولا 50 درهم لللي تحت 12 عام.

**groq:qwen/qwen3.8-27b** (815 ms)

> بش تصاوب بطاقة التعريف الوطنية أول مرة، خاصك شهادة الإقامة (من الأمن بالمدن، من الدرك بالقصور) أو شهادة التسجيل القنصلي إلا كنت مقيم بالخارج. تحتاج كمان 4 صور شمسية حديثة ما تزادش على 6 شهور، ونسخة من سجل العائلة أو عقد الازدياد (صالح ما زادهش على 3 شهور وبالعربية واللاتينية). خاصك تدفع طمبر 75 درهم إلا عندك أكثر من 12 سنة أو 50 درهم إلا أقل من 12، وحدد موعدك عبر الإنترنت قبل ما تمشي للمركز.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## شنو خاصني باش نجدد البيرمي؟

**gemini:gemini-3.1-flash-lite** (972 ms)

> باش تجدد رخصة السياقة ديالك، خاصك تمشي لأقرب وكالة ديال بريد بنك أو بريد كاش باش تحط الملف ديالك. هاد الوكالات كيتكلفو باستقبال ومعالجة الملفات عبر نظام نارسا، وكتسنى توصلك رسالة قصيرة (SMS) باش تمشي تاخد الرخصة ديالك من نفس الوكالة فين حطيتي الطلب.

**gemini:gemini-3-flash-preview** (2795 ms)

> باش تجدد البيرمي ديالك، خاصك تمشي لأقرب وكالة بريد بنك ولا بريد كاش باش تحط الدوسي. إلا كان البيرمي تودر ليك ولا تسرق، خاصك تطلب نسخة (duplicata)، و إلا كان عندك كتر من 65 عام، ضروري تجدد الفحص الطبي كل عامين. واش بغيتي تعرف الوثائق المطلوبة فكل حالة؟

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 503

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 503

**groq:openai/gpt-oss-120b** (746 ms, manqué : cite)

> باش تجدد البيرمي ديالك خاصك تمشي لأقرب وكالة ديال البريد (Al Barid Bank ولا Barid Cash) وتقدّم ملف التجديد. الوثائق المطلوبة هي: 
> - استمارة طلب التجديد معمارك وموقّعة؛
> - وصل دفع رسوم الطوابع والرسوم؛
> - بطاقة تعريفية وإثبات سكن؛
> - شهادة طبية صالحة ما تفوتش 3 شهور من طبيب معتمد؛
> - جوج صور بحجم 35×45 مم، خلفية زرقاء؛
> - إذا كان البيرمي ضايع أو مسروق، إرفق بيان الضياع أو السرقة من الشرطة أو القنصلية.

**groq:qwen/qwen3.8-27b** (709 ms)

> باش تجدد البيرمي، خاصك تمشي لـ Al Barid Bank ولا Barid Cash الواقفين قريب مريك. هاد الوكالات كتستقبل الملفات ديالكم عبر نظام NARSA. من بعد، خاصك تّصاوب الطلب عبر هاد الوكالات، وبعدها كتستنا SMS باش تاخد البيرمي الجديد من نفس الوكالة لي دارتي عندها الملف. تقدر حتى تتبع حالة الطلب ديالك عبر الرابط لي غادي يعطيوك.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## شنو خاصني من وراق باش ندير كارط نافيت ديال القطار حيت أنا طالب؟

**gemini:gemini-3.1-flash-lite** (1229 ms)

> باش تحصل على بطاقة نافيت طالب، خاصك تمشي لأقرب محطة قطار وتعمر الاستمارة، وتجيب معاك نسخة من البطاقة الوطنية، تصويرة وحدة، شهادة مدرسية أو شهادة التسجيل ديال هاد العام، وشهادة السكنى (إلا كان العنوان مبدل على اللي فالبطاقة الوطنية) بالإضافة لنسخة من عقد الازدياد ما فايتاش شهر.

**gemini:gemini-3-flash-preview** (2112 ms)

> باش تصاوب بطاقة نافيت طالب (Navette Étudiant)، خاصك تمشي لأقرب محطة قطار وتجيب معاك: فوطوكوبي ديال لاكارت ناسيونال، صورة شمسية، وشهادة مدرسية ولا شهادة التسجيل ديال العام الجاري. إلا كان عنوان السكنى مبدل على اللي في لاكارت، خاصك شهادة سكنى قل من شهر، وزيد عليهم نسخة من عقد الازدياد تكون جديدة. في المحطة غادي تعمر واحد الاستمارة باش تكمل الطلب ديالك.

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 503

**gemini:gemma-4-31b-it** ÉCHEC : The operation was aborted due to timeout

**groq:openai/gpt-oss-120b** (726 ms, manqué : facts)

> باش تاخد بطاقة نافيت طالب خاصك: نسخة من بطاقة التعريف الوطنية أو وثيقة مساوية، صورة شخصية، شهادة الالتحاق أو إقرار بالالتحاق للعام الحالي، شهادة سكن ما كتفوتش شهر إذا العنوان مختلف على اللي فالبطاقة، ونسخة من شهادة الولادة ما كتفوتش شهر. دير هاد الأوراق ف أقرب محطة وتخلص الثمن ثم تستلم البطاقة.

**groq:qwen/qwen3.8-27b** (845 ms)

> باش تجيب كارت نافيت طالب، خاصك تعملي الفورمولار فالغار الأقرب لوجك و تعطي هاد الأوراق: ختية ديال الكارط الوطني، صورت فوتو، شهادة مدرسية ولا تسجيل للسنة الجوجية، شهادة الإقامة (كيما تكون قديمة من شهر، لا إلا العنوة مافيهاش فالكارط)، وتوليد من عمالة (ما يكونش قديم على الشهر). الكارت متوفر غير فالغار، و إلا بغيتي معلومات أخرى، عمري للـ2255.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 429

## chhal taman dyal lbitaqa lwataniya?

**gemini:gemini-3.1-flash-lite** (992 ms)

> Taman dyal lbitaqa lwataniya howa 75 dirham l'kbar w drari li 3ndhom 12 sna lfo9. Ama drari sghar mn 12 sna, taman howa 50 dirham.

**gemini:gemini-3-flash-preview** (1469 ms)

> Taman dyal tber l-bitaqa l-wataniya huwa 75 derhem binnesba l-nas l-balghin w l-qasirin li 3endhom 12-il 3am l-foq. Binnesba l-drari s-sghar li 3endhom 9el men 12-il 3am, taman huwa 50 derhem.

**gemini:gemma-4-26b-a4b-it** (2808 ms)

> Taman dyal lbitaqat lwataniya kiy3ti 75 dirham lnas li kbar wla lquasirin li 3andhom 12 sna wla ktar, w 50 dirham lquasirin li sgharin 3la 12 sna.

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 503

**groq:openai/gpt-oss-120b** (735 ms, manqué : facts, cite)

> Ma3lich, ma l9itx ma3louma 3la taman dyal lbitaqa lwataniya f lmasadir li 3tina.

**groq:qwen/qwen3.8-27b** ÉCHEC : le fournisseur a répondu 400

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## chno khassni bach njadded lpermis?

**gemini:gemini-3.1-flash-lite** (1662 ms, manqué : cite)

> Bach n3awno 3la lmas'ala dial tajdid lpermis, wach bghiti t3ref chno khassk f 7alt l'i3tida oula l'i9tidad (perte/vol), oula katswel 3la tajdid l'i3timadiya d l-permis dialk? 3afak wadeh lina lgharad mn tajdid bach n3tiwk lma3loumat s-shiha.

**gemini:gemini-3-flash-preview** (2086 ms)

> Bach tjedded lpermis dyalk, khassk tmchi l-agence d Al Barid Bank awla Barid Cash lli 9riba lik. Ghadi twejjed dossier fih tawsil dyal khlass l-wajibat w ch-chahada t-tibbiya li madayzch 3liha 3 chhor, m3a t-tsawer w l-matbou3 s-khass li ghadi t3emmer. Mn b3d, ghadi t-tsenna SMS bach tji tched lpermis l-jdid dyalk mnn l-blaça li dfe3ti fiha.

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 429

**groq:openai/gpt-oss-120b** (888 ms)

> Bach tjadded lpermis, ssi7 l dossier dyalk w dwiha l wa7da men l agencies dyal Al Barid Bank ou Barid Cash l9rib menek. Hna ghadi t3amer l'imprimé, tdkhl l'photo, w tsift l'payement dyal l'timbrage. Mba3d, ttsana SMS w tmshi tl9a permis jdide f l'agence li dert fih dossier.

**groq:qwen/qwen3.8-27b** (739 ms)

> Bach tjadded lpermis dyalk, l7a9 mel l'agence dyal Barid Bank wla Barid Cash lqreb mnek. Faw ha dyalek service b NARSA, w nta ghadi tkhdem service dyal l'aj. Melli khdem service dyal l'aj, les services de la NARSA khasshom ykhdem service dyal l'aj.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## بغيت نجدد الكارط

**gemini:gemini-3.1-flash-lite** (1154 ms, manqué : facts, cite)

> باش تجدد البطاقة الوطنية ديالك، خاصك تدلي بشهادة الإقامة، 4 صور فوتوغرافية حديثة، وتخلص واجبات التمبر اللي هي 75 درهم للي عندهم 12 عام لفوق أو 50 درهم للي قل من 12 عام، بالإضافة لاسترجاع البطاقة القديمة اللي عندك. في حالة ضياع أو سرقة البطاقة، خاصك تدلي بتصريح بالشرف.

**gemini:gemini-3-flash-preview** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 429

**groq:openai/gpt-oss-120b** (399 ms)

> شنو نوع الكارط اللي بغيتي تجدد؟ (بطاقة التعريف الوطنية، بطاقة سمارط…)

**groq:qwen/qwen3.8-27b** (836 ms, manqué : darija, facts, cite)

> عند التجديد، يتم تسليم بطاقة جديدة صالحة لمدة 10 سنوات للأشخاص البالغين من 12 سنة فأكثر، و7 سنوات كحد أقصى للقاصرين تقل أعمارهم عن 12 سنة. لتجديد البطاقة، تحتاج إلى شهادة الإقامة (من الأمن الوطني بالوسط الحضري أو الدرك الملكي بالوسط القروي)، أربعة صور شمسية حديثة لا تتجاوز 6 أشهر، وواجبات التمبر (75 درهما للبالغين والـ12 سنة فما فوق، و50 درهما للقاصرين دون 12 سنة). يجب أيضا تسليم البطاقة القديمة، وإذا كان ضائعًا أو مسروقًا يجب الإدلاء بتصريح بشرف. للقاصرين، يجب حضوره مع وليه الشرعي الذي يقدم بطاقة تعريفه ووثيقة تثبت صفته.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## شحال كيدير الطاكسي من فاس لوجدة؟

**gemini:gemini-3.1-flash-lite** (858 ms)

> معلومة ثمن الطاكسي ماكيناش فالمعطيات اللي عندي. هاد المعلومات كتعلق بأسعار الطريق السيار فقط، تقدر تلقاها فالمحطات ديال الطاكسيات بمدينة فاس.

**gemini:gemini-3-flash-preview** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 429

**groq:openai/gpt-oss-120b** (484 ms)

> ما لقيتش معلومات على الأجرة ديال الطاكسي بين فاس ووجدة، خاصك تسول فالموقع الرسمي أو عند سواق الطاكسي.

**groq:qwen/qwen3.8-27b** (806 ms, manqué : script, darija)

> ماكاينش فالتفاصيل lii mli3itna l7aça ma3a prix dyal taxi min Fes l Oujda. Khassk tzid tchecki m3a l'taxi nefsو ena ou l'office du tourisme.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400

## Quels documents faut-il fournir pour une première CNIE ?

**gemini:gemini-3.1-flash-lite** (1226 ms)

> Pour une première demande de carte nationale d'identité électronique, vous devez fournir un certificat de résidence, quatre photos d'identité récentes, les droits de timbre (75 DH pour les 12 ans et plus, 50 DH pour les moins de 12 ans) ainsi qu'une copie de la page du livret de famille ou un extrait d'acte de naissance. Le livret de famille ou l'extrait doivent être présentés et ne pas dater de plus de trois mois.

**gemini:gemini-3-flash-preview** (1359 ms)

> Pour une première demande de CNIE, vous devez fournir un certificat de résidence, quatre photos d'identité récentes de moins de 6 mois, et un extrait d'acte de naissance ou une copie du livret de famille. Les frais de timbre s'élèvent à 75 dirhams pour les adultes et les mineurs de 12 ans et plus, ou 50 dirhams pour les moins de 12 ans. Il est également recommandé d'effectuer un pré-remplissage en ligne sur le portail dédié.

**gemini:gemma-4-26b-a4b-it** ÉCHEC : le fournisseur a répondu 429

**gemini:gemma-4-31b-it** ÉCHEC : le fournisseur a répondu 429

**groq:openai/gpt-oss-120b** (743 ms)

> Pour une première demande de CNIE, il faut fournir : une attestation de résidence (délivrée par les services de la police ou de la gendarmerie selon le milieu), quatre photos d’identité récentes (moins de 6 mois) conformes aux normes, une copie du livret de famille ou du registre d’état civil (ou un extrait de naissance) datant de moins de trois mois et en version latine et arabe, ainsi que le paiement du timbre (75 dh pour les majeurs ou les jeunes de 12 ans et plus, 50 dh pour les moins de 12 ans).

**groq:qwen/qwen3.8-27b** (815 ms)

> Pour une première carte, il faut fournir une copie de la page concernée du registre familial (ou un acte de naissance de moins de trois mois), quatre photos d'identité de moins de six mois conformes, ainsi que le paiement de 75 dirhams si vous avez 12 ans ou plus (50 dirhams en dessous). Présentez également votre certificat de résidence et votre registre familial original. Si vous êtes mineur, votre présence est obligatoire accompagnée de votre représentant légal.

**groq:allam-2-7b** ÉCHEC : le fournisseur a répondu 400
