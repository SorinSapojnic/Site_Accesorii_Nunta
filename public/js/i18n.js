/* ═══════════════════════════════════════════════
   I18N — RO (implicit) / RU / EN
   Se încarcă ÎNAINTE de app.js.
═══════════════════════════════════════════════ */

const I18N_STRINGS = {
  ro: {
    'menu.label': 'Meniu',
    'search.label': 'Căutare',
    'cart.label': 'Coș',
    'nav.home': 'Acasă',
    'nav.catalog': 'Catalog',
    'nav.contact': 'Contact',
    'search.placeholder': 'Caută produse... (ex: lumânări, pahare, buchet)',
    'mnav.home': '🏠 Acasă',
    'mnav.catalog': '🛍️ Catalog',
    'mnav.contact': '📍 Contact',

    'hero.pretitle': 'Magazin accesorii nuntă · Chișinău',
    'hero.title1': 'Fiecare detaliu',
    'hero.title2': 'contează',
    'hero.sub': 'Lumânări, buchete, pahare, invitații și tot ce ai nevoie<br>pentru nunta viselor tale — livrate în Chișinău și toată Moldova',
    'hero.cta1': '✦ Explorează Catalogul',
    'hero.cta2': '📞 Sună-ne acum',
    'hero.scroll': 'Scroll',

    'cats.eyebrow': 'Colecțiile noastre',
    'cats.title': 'Explorează Categoriile',
    'cats.sub': 'Tot ce ai nevoie pentru ziua ta specială, într-un singur loc',
    'cats.count': 'produse',

    'new.eyebrow': 'Ultimele noutăți',
    'new.title': 'Produse Noi',
    'new.sub': 'Proaspăt adăugate în colecție',
    'new.seeall': 'Vezi toate →',

    'benefits.eyebrow': 'De ce noi',
    'benefits.title': 'Cumpărături fără griji',
    'benefits.sub': 'Simplitate, calitate și livrare rapidă — promisiunea noastră',
    'benefits.1.title': 'Livrare în Chișinău',
    'benefits.1.text': '100 MDL la comenzi sub 500 MDL. Complet gratuit la comenzi de 500 MDL sau mai mult.',
    'benefits.2.title': 'Ramburs la livrare',
    'benefits.2.text': 'Plata se face la primirea coletului. Fără riscuri, fără avans, 100% siguranță.',
    'benefits.3.title': 'Calitate garantată',
    'benefits.3.text': 'Fiecare produs este atent selectat pentru a fi perfect la ziua ta specială.',
    'benefits.4.title': 'Toată Moldova',
    'benefits.4.text': 'Livrăm în orice colț al Republicii Moldova prin poștă sau servicii de curier.',

    'contact.eyebrow': 'Suntem aproape',
    'contact.title': 'Contactează-ne',
    'contact.sub': 'Răspundem rapid pe Viber, WhatsApp sau telefon',
    'contact.phone': 'Telefon',
    'contact.location': 'Locație',
    'contact.schedule': 'Program',
    'contact.viber': 'Viber / WhatsApp',
    'contact.address': 'Strada Calea Moșilor 4, Chișinău, Republica Moldova',
    'contact.closed.mon': 'Luni: Închis',
    'contact.hours': 'Marți – Duminică: 09:00 – 17:00',
    'contact.writeus': 'Scrie-ne acum',

    'map.eyebrow': 'Ne găsești ușor',
    'map.title1': 'Vino să ne',
    'map.title2': 'vizitezi',
    'map.address': 'Adresă',
    'map.phone': 'Telefon',
    'map.hours.label': 'Program de lucru',
    'map.consult.label': 'Consultanță gratuită',
    'map.consult.text': 'Vino să alegi împreună cu noi cele mai frumoase accesorii pentru nunta ta',
    'map.openlink': '📍 Deschide în Google Maps',

    'catalog.filter': 'Filtrează',
    'catalog.reset': 'Resetează',
    'catalog.search.placeholder': 'Caută în catalog...',
    'catalog.breadcrumb': 'Catalog',
    'catalog.search.breadcrumb': 'Căutare',
    'sort.default': 'Sortare implicită',
    'sort.price.asc': 'Preț crescător',
    'sort.price.desc': 'Preț descrescător',
    'sort.new': 'Noutăți întâi',
    'sort.name.asc': 'Nume A–Z',
    'catalog.mobilefilter': 'Filtrează',
    'catalog.empty': 'Nu au fost găsite produse.',
    'catalog.empty.hint': 'Încearcă să modifici filtrele sau căutarea.',
    'catalog.resultscount': 'produse',
    'product.soldout.title': 'Stoc epuizat',
    'product.addtocart.title': 'Adaugă în coș',

    'product.back': '← Înapoi la catalog',
    'product.addtocart': '🛍️ Adaugă în coș',
    'product.added': '✓ Adăugat în coș!',
    'product.soldout': '✕ Momentan stoc epuizat',
    'product.freedelivery': '<strong>Livrare gratuită</strong> în Chișinău!',
    'product.deliverynote': 'Livrare Chișinău: <strong>100 MDL</strong> (gratuit la 500+ MDL)',
    'product.related': 'Produse similare',

    'checkout.title': 'Finalizează Comanda',
    'checkout.personal': 'Date personale',
    'checkout.fullname': 'Prenume și Nume',
    'checkout.fullname.placeholder': 'ex: Maria Ionescu',
    'checkout.phone': 'Telefon',
    'checkout.phone.placeholder': '+373 xx xxx xxx',
    'checkout.email': 'Email',
    'checkout.email.placeholder': 'exemplu@email.com',
    'checkout.optional': '(opțional)',
    'checkout.delivery': 'Adresa de livrare',
    'checkout.city': 'Localitate',
    'checkout.city.select': '-- Selectează --',
    'checkout.city.pickup': 'Ridicare din magazin (gratuit)',
    'checkout.city.chisinau': 'Chișinău (livrare 100 MDL / gratuit la 500+ MDL)',
    'checkout.city.other': 'Altă localitate (prin poștă/curier, contra-cost)',
    'checkout.delivery.othernote': '📦 Livrare prin curier pe întreg teritoriul Republicii Moldova. Costul livrării se confirmă telefonic în funcție de localitate.',
    'checkout.delivery.pickupnote': '🏬 Ridici comanda de la <strong>Strada Calea Moșilor 4, Chișinău</strong>. Program: Marți – Duminică, 09:00 – 17:00 (Luni închis). Te contactăm telefonic când comanda e pregătită.',
    'checkout.address': 'Adresa',
    'checkout.address.placeholder': 'Strada, nr., ap.',
    'checkout.notes': 'Note pentru comandă',
    'checkout.notes.placeholder': 'Culori preferate, detalii speciale, etc.',
    'checkout.payment': 'Plată: <strong>Ramburs la livrare</strong> — plătești când primești coletul',
    'checkout.submit': 'Plasează Comanda',
    'checkout.submitting': 'Se trimite...',
    'checkout.summary.title': 'Sumar Comandă',
    'checkout.summary.subtotal': 'Subtotal',
    'checkout.summary.delivery': 'Livrare',
    'checkout.summary.total': 'Total',
    'checkout.summary.continueshopping': '← Continuă cumpărăturile',
    'checkout.summary.deliveryconfirm': 'Se confirmă telefonic',
    'checkout.summary.plusdelivery': ' MDL + livrare',
    'checkout.summary.free': '✓ Gratuit',

    'success.title': 'Mulțumim pentru comandă!',
    'success.msg': 'Comanda ta a fost plasată cu succes. Te vom contacta în scurt timp pentru confirmare și detalii de livrare.',
    'success.orderid': 'Nr. comandă:',
    'success.home': 'Înapoi la pagina principală',
    'success.continueshopping': 'Continuă cumpărăturile',

    'footer.brandtext': 'Accesorii elegante pentru nunta ta de vis. Calitate, rafinament și atenție la fiecare detaliu.',
    'footer.categories': 'Categorii',
    'footer.contact': 'Contact',
    'footer.closed.mon': '🕐 Luni: Închis',
    'footer.hours': '🕐 Marți – Duminică: 09:00 – 17:00',
    'footer.copyright': 'Accesorii Nuntă – Chișinău. Toate drepturile rezervate.',
    'footer.madewith': 'Făcut cu <span class="footer-bottom-heart">♥</span> pentru mirese din Moldova',

    'cart.title': 'Coșul tău 🛍️',
    'cart.subtotal': 'Subtotal',
    'cart.delivery': 'Livrare (Chișinău)',
    'cart.total': 'Total estimat',
    'cart.checkout': 'Finalizează Comanda →',
    'cart.continueshopping': 'Continuă cumpărăturile',
    'cart.empty': 'Coșul tău este gol',
    'cart.browse': 'Explorează catalogul',

    'backtotop.title': 'Înapoi sus',
    'loading': 'Se încarcă...',

    'toast.loaderror': 'Eroare la încărcarea produselor.',
    'toast.cartempty': 'Coșul tău este gol!',
    'toast.addedtocart': 'adăugat în coș 🛍️',
    'toast.ordererror': 'Eroare la trimiterea comenzii. Contactați-ne telefonic.',
    'validate.name': 'Introduceți numele',
    'validate.phone': 'Introduceți telefonul',
    'validate.city': 'Selectați localitatea',
    'validate.address': 'Introduceți adresa',
  },

  ru: {
    'menu.label': 'Меню',
    'search.label': 'Поиск',
    'cart.label': 'Корзина',
    'nav.home': 'Главная',
    'nav.catalog': 'Каталог',
    'nav.contact': 'Контакты',
    'search.placeholder': 'Поиск товаров... (напр: свечи, бокалы, букет)',
    'mnav.home': '🏠 Главная',
    'mnav.catalog': '🛍️ Каталог',
    'mnav.contact': '📍 Контакты',

    'hero.pretitle': 'Магазин свадебных аксессуаров · Кишинёв',
    'hero.title1': 'Каждая деталь',
    'hero.title2': 'имеет значение',
    'hero.sub': 'Свечи, букеты, бокалы, приглашения и всё необходимое<br>для свадьбы твоей мечты — доставка по Кишинёву и всей Молдове',
    'hero.cta1': '✦ Смотреть каталог',
    'hero.cta2': '📞 Позвонить нам',
    'hero.scroll': 'Scroll',

    'cats.eyebrow': 'Наши коллекции',
    'cats.title': 'Изучите категории',
    'cats.sub': 'Всё необходимое для твоего особого дня в одном месте',
    'cats.count': 'товаров',

    'new.eyebrow': 'Последние новинки',
    'new.title': 'Новые товары',
    'new.sub': 'Свежие поступления в коллекцию',
    'new.seeall': 'Смотреть все →',

    'benefits.eyebrow': 'Почему мы',
    'benefits.title': 'Покупки без забот',
    'benefits.sub': 'Простота, качество и быстрая доставка — наше обещание',
    'benefits.1.title': 'Доставка по Кишинёву',
    'benefits.1.text': '100 MDL при заказе до 500 MDL. Бесплатно при заказе от 500 MDL.',
    'benefits.2.title': 'Оплата при получении',
    'benefits.2.text': 'Оплата при получении посылки. Без рисков, без предоплаты, 100% безопасность.',
    'benefits.3.title': 'Гарантированное качество',
    'benefits.3.text': 'Каждый товар тщательно отобран, чтобы быть идеальным в твой особый день.',
    'benefits.4.title': 'По всей Молдове',
    'benefits.4.text': 'Доставляем в любой уголок Республики Молдова почтой или курьерскими службами.',

    'contact.eyebrow': 'Мы рядом',
    'contact.title': 'Связаться с нами',
    'contact.sub': 'Быстро отвечаем в Viber, WhatsApp или по телефону',
    'contact.phone': 'Телефон',
    'contact.location': 'Адрес',
    'contact.schedule': 'График работы',
    'contact.viber': 'Viber / WhatsApp',
    'contact.address': 'Улица Каля Мошилор 4, Кишинёв, Республика Молдова',
    'contact.closed.mon': 'Понедельник: Закрыто',
    'contact.hours': 'Вторник – Воскресенье: 09:00 – 17:00',
    'contact.writeus': 'Написать нам',

    'map.eyebrow': 'Легко нас найти',
    'map.title1': 'Приезжай к нам в',
    'map.title2': 'гости',
    'map.address': 'Адрес',
    'map.phone': 'Телефон',
    'map.hours.label': 'График работы',
    'map.consult.label': 'Бесплатная консультация',
    'map.consult.text': 'Приходи выбрать вместе с нами самые красивые аксессуары для твоей свадьбы',
    'map.openlink': '📍 Открыть в Google Maps',

    'catalog.filter': 'Фильтр',
    'catalog.reset': 'Сбросить',
    'catalog.search.placeholder': 'Поиск в каталоге...',
    'catalog.breadcrumb': 'Каталог',
    'catalog.search.breadcrumb': 'Поиск',
    'sort.default': 'Сортировка по умолчанию',
    'sort.price.asc': 'Цена по возрастанию',
    'sort.price.desc': 'Цена по убыванию',
    'sort.new': 'Сначала новинки',
    'sort.name.asc': 'Название A–Z',
    'catalog.mobilefilter': 'Фильтр',
    'catalog.empty': 'Товары не найдены.',
    'catalog.empty.hint': 'Попробуйте изменить фильтры или поиск.',
    'catalog.resultscount': 'товаров',
    'product.soldout.title': 'Нет в наличии',
    'product.addtocart.title': 'Добавить в корзину',

    'product.back': '← Назад в каталог',
    'product.addtocart': '🛍️ Добавить в корзину',
    'product.added': '✓ Добавлено в корзину!',
    'product.soldout': '✕ Сейчас нет в наличии',
    'product.freedelivery': '<strong>Бесплатная доставка</strong> по Кишинёву!',
    'product.deliverynote': 'Доставка по Кишинёву: <strong>100 MDL</strong> (бесплатно от 500+ MDL)',
    'product.related': 'Похожие товары',

    'checkout.title': 'Оформить заказ',
    'checkout.personal': 'Личные данные',
    'checkout.fullname': 'Имя и фамилия',
    'checkout.fullname.placeholder': 'напр: Мария Ионеску',
    'checkout.phone': 'Телефон',
    'checkout.phone.placeholder': '+373 xx xxx xxx',
    'checkout.email': 'Email',
    'checkout.email.placeholder': 'example@email.com',
    'checkout.optional': '(необязательно)',
    'checkout.delivery': 'Адрес доставки',
    'checkout.city': 'Населённый пункт',
    'checkout.city.select': '-- Выберите --',
    'checkout.city.pickup': 'Самовывоз из магазина (бесплатно)',
    'checkout.city.chisinau': 'Кишинёв (доставка 100 MDL / бесплатно от 500+ MDL)',
    'checkout.city.other': 'Другой населённый пункт (почтой/курьером, платно)',
    'checkout.delivery.othernote': '📦 Доставка курьером по всей территории Республики Молдова. Стоимость доставки подтверждается по телефону в зависимости от населённого пункта.',
    'checkout.delivery.pickupnote': '🏬 Забираете заказ по адресу <strong>улица Каля Мошилор 4, Кишинёв</strong>. График: Вторник – Воскресенье, 09:00 – 17:00 (Понедельник выходной). Мы свяжемся с вами по телефону, когда заказ будет готов.',
    'checkout.address': 'Адрес',
    'checkout.address.placeholder': 'Улица, дом, квартира',
    'checkout.notes': 'Примечания к заказу',
    'checkout.notes.placeholder': 'Предпочитаемые цвета, особые детали и т.д.',
    'checkout.payment': 'Оплата: <strong>При получении</strong> — платите, когда получаете посылку',
    'checkout.submit': 'Оформить заказ',
    'checkout.submitting': 'Отправка...',
    'checkout.summary.title': 'Итог заказа',
    'checkout.summary.subtotal': 'Подытог',
    'checkout.summary.delivery': 'Доставка',
    'checkout.summary.total': 'Итого',
    'checkout.summary.continueshopping': '← Продолжить покупки',
    'checkout.summary.deliveryconfirm': 'Подтверждается по телефону',
    'checkout.summary.plusdelivery': ' MDL + доставка',
    'checkout.summary.free': '✓ Бесплатно',

    'success.title': 'Спасибо за заказ!',
    'success.msg': 'Ваш заказ успешно оформлен. Мы свяжемся с вами в ближайшее время для подтверждения и деталей доставки.',
    'success.orderid': 'Номер заказа:',
    'success.home': 'Вернуться на главную',
    'success.continueshopping': 'Продолжить покупки',

    'footer.brandtext': 'Изысканные аксессуары для свадьбы твоей мечты. Качество, элегантность и внимание к каждой детали.',
    'footer.categories': 'Категории',
    'footer.contact': 'Контакты',
    'footer.closed.mon': '🕐 Понедельник: Закрыто',
    'footer.hours': '🕐 Вторник – Воскресенье: 09:00 – 17:00',
    'footer.copyright': 'Lena Accesorii Nuntă – Кишинёв. Все права защищены.',
    'footer.madewith': 'Сделано с <span class="footer-bottom-heart">♥</span> для невест Молдовы',

    'cart.title': 'Ваша корзина 🛍️',
    'cart.subtotal': 'Подытог',
    'cart.delivery': 'Доставка (Кишинёв)',
    'cart.total': 'Итого (примерно)',
    'cart.checkout': 'Оформить заказ →',
    'cart.continueshopping': 'Продолжить покупки',
    'cart.empty': 'Ваша корзина пуста',
    'cart.browse': 'Смотреть каталог',

    'backtotop.title': 'Наверх',
    'loading': 'Загрузка...',

    'toast.loaderror': 'Ошибка при загрузке товаров.',
    'toast.cartempty': 'Ваша корзина пуста!',
    'toast.addedtocart': 'добавлен в корзину 🛍️',
    'toast.ordererror': 'Ошибка при отправке заказа. Свяжитесь с нами по телефону.',
    'validate.name': 'Введите имя',
    'validate.phone': 'Введите телефон',
    'validate.city': 'Выберите населённый пункт',
    'validate.address': 'Введите адрес',
  },

  en: {
    'menu.label': 'Menu',
    'search.label': 'Search',
    'cart.label': 'Cart',
    'nav.home': 'Home',
    'nav.catalog': 'Catalog',
    'nav.contact': 'Contact',
    'search.placeholder': 'Search products... (e.g. candles, glasses, bouquet)',
    'mnav.home': '🏠 Home',
    'mnav.catalog': '🛍️ Catalog',
    'mnav.contact': '📍 Contact',

    'hero.pretitle': 'Wedding accessories shop · Chișinău',
    'hero.title1': 'Every detail',
    'hero.title2': 'matters',
    'hero.sub': 'Candles, bouquets, glasses, invitations and everything you need<br>for your dream wedding — delivered in Chișinău and all over Moldova',
    'hero.cta1': '✦ Explore the Catalog',
    'hero.cta2': '📞 Call us now',
    'hero.scroll': 'Scroll',

    'cats.eyebrow': 'Our collections',
    'cats.title': 'Explore the Categories',
    'cats.sub': 'Everything you need for your special day, in one place',
    'cats.count': 'products',

    'new.eyebrow': 'Latest arrivals',
    'new.title': 'New Products',
    'new.sub': 'Freshly added to the collection',
    'new.seeall': 'See all →',

    'benefits.eyebrow': 'Why us',
    'benefits.title': 'Shopping without worries',
    'benefits.sub': 'Simplicity, quality and fast delivery — our promise',
    'benefits.1.title': 'Delivery in Chișinău',
    'benefits.1.text': '100 MDL for orders under 500 MDL. Completely free for orders of 500 MDL or more.',
    'benefits.2.title': 'Cash on delivery',
    'benefits.2.text': 'Pay when you receive the package. No risk, no advance payment, 100% safe.',
    'benefits.3.title': 'Guaranteed quality',
    'benefits.3.text': 'Every product is carefully selected to be perfect for your special day.',
    'benefits.4.title': 'All over Moldova',
    'benefits.4.text': 'We deliver to every corner of the Republic of Moldova by mail or courier.',

    'contact.eyebrow': "We're close by",
    'contact.title': 'Contact Us',
    'contact.sub': 'We reply quickly on Viber, WhatsApp or phone',
    'contact.phone': 'Phone',
    'contact.location': 'Location',
    'contact.schedule': 'Hours',
    'contact.viber': 'Viber / WhatsApp',
    'contact.address': 'Calea Moșilor Street 4, Chișinău, Republic of Moldova',
    'contact.closed.mon': 'Monday: Closed',
    'contact.hours': 'Tuesday – Sunday: 09:00 – 17:00',
    'contact.writeus': 'Message us now',

    'map.eyebrow': 'Easy to find',
    'map.title1': 'Come',
    'map.title2': 'visit us',
    'map.address': 'Address',
    'map.phone': 'Phone',
    'map.hours.label': 'Business hours',
    'map.consult.label': 'Free consultation',
    'map.consult.text': 'Come choose the most beautiful accessories for your wedding together with us',
    'map.openlink': '📍 Open in Google Maps',

    'catalog.filter': 'Filter',
    'catalog.reset': 'Reset',
    'catalog.search.placeholder': 'Search the catalog...',
    'catalog.breadcrumb': 'Catalog',
    'catalog.search.breadcrumb': 'Search',
    'sort.default': 'Default sorting',
    'sort.price.asc': 'Price ascending',
    'sort.price.desc': 'Price descending',
    'sort.new': 'Newest first',
    'sort.name.asc': 'Name A–Z',
    'catalog.mobilefilter': 'Filter',
    'catalog.empty': 'No products found.',
    'catalog.empty.hint': 'Try changing the filters or search.',
    'catalog.resultscount': 'products',
    'product.soldout.title': 'Sold out',
    'product.addtocart.title': 'Add to cart',

    'product.back': '← Back to catalog',
    'product.addtocart': '🛍️ Add to cart',
    'product.added': '✓ Added to cart!',
    'product.soldout': '✕ Currently sold out',
    'product.freedelivery': '<strong>Free delivery</strong> in Chișinău!',
    'product.deliverynote': 'Delivery in Chișinău: <strong>100 MDL</strong> (free above 500+ MDL)',
    'product.related': 'Related products',

    'checkout.title': 'Complete Your Order',
    'checkout.personal': 'Personal details',
    'checkout.fullname': 'Full name',
    'checkout.fullname.placeholder': 'e.g. Maria Ionescu',
    'checkout.phone': 'Phone',
    'checkout.phone.placeholder': '+373 xx xxx xxx',
    'checkout.email': 'Email',
    'checkout.email.placeholder': 'example@email.com',
    'checkout.optional': '(optional)',
    'checkout.delivery': 'Delivery address',
    'checkout.city': 'City',
    'checkout.city.select': '-- Select --',
    'checkout.city.pickup': 'Store pickup (free)',
    'checkout.city.chisinau': 'Chișinău (delivery 100 MDL / free above 500+ MDL)',
    'checkout.city.other': 'Other city (by mail/courier, paid)',
    'checkout.delivery.othernote': '📦 Courier delivery across the whole territory of the Republic of Moldova. Delivery cost is confirmed by phone depending on the city.',
    'checkout.delivery.pickupnote': '🏬 You pick up your order at <strong>Calea Moșilor Street 4, Chișinău</strong>. Hours: Tuesday – Sunday, 09:00 – 17:00 (Closed Monday). We will call you when your order is ready.',
    'checkout.address': 'Address',
    'checkout.address.placeholder': 'Street, number, apt.',
    'checkout.notes': 'Order notes',
    'checkout.notes.placeholder': 'Preferred colors, special details, etc.',
    'checkout.payment': 'Payment: <strong>Cash on delivery</strong> — you pay when you receive the package',
    'checkout.submit': 'Place Order',
    'checkout.submitting': 'Sending...',
    'checkout.summary.title': 'Order Summary',
    'checkout.summary.subtotal': 'Subtotal',
    'checkout.summary.delivery': 'Delivery',
    'checkout.summary.total': 'Total',
    'checkout.summary.continueshopping': '← Continue shopping',
    'checkout.summary.deliveryconfirm': 'Confirmed by phone',
    'checkout.summary.plusdelivery': ' MDL + delivery',
    'checkout.summary.free': '✓ Free',

    'success.title': 'Thank you for your order!',
    'success.msg': 'Your order has been placed successfully. We will contact you shortly to confirm and arrange delivery details.',
    'success.orderid': 'Order no.:',
    'success.home': 'Back to homepage',
    'success.continueshopping': 'Continue shopping',

    'footer.brandtext': 'Elegant accessories for your dream wedding. Quality, refinement and attention to every detail.',
    'footer.categories': 'Categories',
    'footer.contact': 'Contact',
    'footer.closed.mon': '🕐 Monday: Closed',
    'footer.hours': '🕐 Tuesday – Sunday: 09:00 – 17:00',
    'footer.copyright': 'Lena Accesorii Nuntă – Chișinău. All rights reserved.',
    'footer.madewith': 'Made with <span class="footer-bottom-heart">♥</span> for brides of Moldova',

    'cart.title': 'Your Cart 🛍️',
    'cart.subtotal': 'Subtotal',
    'cart.delivery': 'Delivery (Chișinău)',
    'cart.total': 'Estimated total',
    'cart.checkout': 'Complete Order →',
    'cart.continueshopping': 'Continue shopping',
    'cart.empty': 'Your cart is empty',
    'cart.browse': 'Explore the catalog',

    'backtotop.title': 'Back to top',
    'loading': 'Loading...',

    'toast.loaderror': 'Error loading products.',
    'toast.cartempty': 'Your cart is empty!',
    'toast.addedtocart': 'added to cart 🛍️',
    'toast.ordererror': 'Error sending the order. Please contact us by phone.',
    'validate.name': 'Enter your name',
    'validate.phone': 'Enter your phone number',
    'validate.city': 'Select your city',
    'validate.address': 'Enter your address',
  },
};

const LANG_NAMES = { ro: 'RO', ru: 'RU', en: 'EN' };

function getLang() {
  return localStorage.getItem('lang') || 'ro';
}

function setLang(lang) {
  if (!I18N_STRINGS[lang]) return;
  localStorage.setItem('lang', lang);
  location.reload();
}

function t(key) {
  const lang = getLang();
  return (I18N_STRINGS[lang] && I18N_STRINGS[lang][key]) || I18N_STRINGS.ro[key] || key;
}

// Alege câmpul tradus al unui produs/categorie (title_ru/title_en etc.), cu fallback pe RO.
function trField(obj, field) {
  const lang = getLang();
  if (lang === 'ro' || !obj) return obj ? obj[field] : '';
  return obj[field + '_' + lang] || obj[field];
}

function trCategory(name) {
  const lang = getLang();
  if (lang === 'ro') return name;
  // Caută un produs care are efectiv traducerea completată — nu primul produs
  // găsit din acea categorie, altfel un produs nou fără traducere ar "ascunde"
  // traducerea deja existentă a altor produse din aceeași categorie.
  const p = allProducts.find(p => p.category === name && p[`category_${lang}`]);
  return (p && p[`category_${lang}`]) || name;
}

function trSubcategory(name) {
  const lang = getLang();
  if (lang === 'ro') return name;
  const p = allProducts.find(p => p.subcategory === name && p[`subcategory_${lang}`]);
  return (p && p[`subcategory_${lang}`]) || name;
}

// Aplică traducerile pe toate elementele cu data-i18n / data-i18n-ph / data-i18n-title din DOM static.
function applyStaticI18n() {
  document.documentElement.lang = getLang();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.innerHTML = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.setAttribute('placeholder', t(el.dataset.i18nPh));
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    el.setAttribute('title', t(el.dataset.i18nTitle));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
}

function renderLangSwitcher(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const current = getLang();
  el.innerHTML = Object.keys(LANG_NAMES).map(lang =>
    `<button class="lang-btn${lang === current ? ' active' : ''}" data-lang="${lang}">${LANG_NAMES[lang]}</button>`
  ).join('');
  el.addEventListener('click', e => {
    const btn = e.target.closest('.lang-btn');
    if (btn) setLang(btn.dataset.lang);
  });
}
