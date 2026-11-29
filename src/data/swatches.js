export const swatches = [
  // --- 1. YOG'OCH TEKSTURALARI (WOOD TEXTURES) ---
  {
    id: "wood-oak",
    category: "wood",
    name: {
      uz: "Oltin Eman (Golden Oak)",
      ru: "Золотой Дуб (Golden Oak)",
      en: "Golden Oak Wood"
    },
    code: "WOOD-801",
    colorHex: "#A05A2C",
    bgGradient: "repeating-linear-gradient(90deg, rgba(58,28,8,0.16) 0px, rgba(58,28,8,0.16) 2px, transparent 2px, transparent 10px), linear-gradient(135deg, #c67d46 0%, #9e5624 52%, #723912 100%)",
    texture: {
      uz: "Yog'och teksturasi (Bo'rtma)",
      ru: "Текстура дерева (Рельефная)",
      en: "Embossed wood texture"
    },
    finish: {
      uz: "Mat / Strukturaviy",
      ru: "Матовый / Структурный",
      en: "Matte / Structural"
    },
    coating: {
      uz: "PVDF 3-qavat",
      ru: "PVDF 3-слойный",
      en: "3-layer PVDF"
    },
    application: {
      uz: "Darvozaxona, karniz, naves osti va hovli fasadlari",
      ru: "Ворота, карнизы, подшивка навесов и фасады коттеджей",
      en: "Gatehouses, cornices, canopy soffits, and villa facades"
    }
  },
  {
    id: "wood-walnut",
    category: "wood",
    name: {
      uz: "To'q Yong'oq (Dark Walnut)",
      ru: "Тёмный Орех (Dark Walnut)",
      en: "Dark Walnut Wood"
    },
    code: "WOOD-804",
    colorHex: "#4A2E18",
    bgGradient: "repeating-linear-gradient(90deg, rgba(25,12,4,0.22) 0px, rgba(25,12,4,0.22) 3px, transparent 3px, transparent 12px), linear-gradient(135deg, #623e21 0%, #452914 55%, #2b1709 100%)",
    texture: {
      uz: "Chuqur yong'oq tomirlari",
      ru: "Глубокие волокна ореха",
      en: "Deep walnut grain"
    },
    finish: {
      uz: "Mat / Tabiiy tekstura",
      ru: "Матовый / Натуральная текстура",
      en: "Matte / Natural texture"
    },
    coating: {
      uz: "PVDF 3-qavat",
      ru: "PVDF 3-слойный",
      en: "3-layer PVDF"
    },
    application: {
      uz: "Premium kottedj fasadlari, darvoza va terassa shiftlari",
      ru: "Фасады премиум коттеджей, ворота и потолки террас",
      en: "Premium villa facades, gates, and terrace ceilings"
    }
  },
  {
    id: "wood-pine",
    category: "wood",
    name: {
      uz: "Och Qarag'ay (Light Pine)",
      ru: "Светлая Сосна (Light Pine)",
      en: "Light Pine Wood"
    },
    code: "WOOD-802",
    colorHex: "#C7905E",
    bgGradient: "repeating-linear-gradient(90deg, rgba(110,68,28,0.12) 0px, rgba(110,68,28,0.12) 2px, transparent 2px, transparent 9px), linear-gradient(135deg, #dfb080 0%, #c48b58 55%, #9f6a3b 100%)",
    texture: {
      uz: "Yengil tabiiy yog'och chiziqlari",
      ru: "Мягкая древесная фактура сосны",
      en: "Soft natural pine grain"
    },
    finish: {
      uz: "Mat / Issiq ohang",
      ru: "Матовый / Тёплый оттенок",
      en: "Matte / Warm tone"
    },
    coating: {
      uz: "PVDF / Poliester",
      ru: "PVDF / Полиэстер",
      en: "PVDF / Polyester"
    },
    application: {
      uz: "Ayvon shiftlari, balkon, koziryok ostki qismi",
      ru: "Потолки террас, балконы, подшивка козырьков",
      en: "Veranda ceilings, balconies, awning soffits"
    }
  },
  {
    id: "wood-mahogany",
    category: "wood",
    name: {
      uz: "Qizil Yog'och (Mahagon / Vishnya)",
      ru: "Красное Дерево (Махагон)",
      en: "Mahogany Redwood"
    },
    code: "WOOD-806",
    colorHex: "#6D291C",
    bgGradient: "repeating-linear-gradient(90deg, rgba(42,10,6,0.2) 0px, rgba(42,10,6,0.2) 2px, transparent 2px, transparent 11px), linear-gradient(135deg, #873625 0%, #682518 55%, #46150d 100%)",
    texture: {
      uz: "Hashamatli qizg'ish yog'och tolasi",
      ru: "Благородная текстура красного дерева",
      en: "Rich reddish hardwood grain"
    },
    finish: {
      uz: "Yarim mat / Bo'rtma",
      ru: "Полуматовый / Рельефный",
      en: "Semi-matte / Embossed"
    },
    coating: {
      uz: "PVDF 3-qavat",
      ru: "PVDF 3-слойный",
      en: "3-layer PVDF"
    },
    application: {
      uz: "Neoklassik karnizlar, ustunlar va kirish darvozalari",
      ru: "Неоклассические карнизы, колонны и парадные ворота",
      en: "Neoclassic cornices, pillars, and grand gateways"
    }
  },

  // --- 2. METALLIK & ALMAZ (METALLIC & SPARKLE) ---
  {
    id: "met-anthracite",
    category: "metallic",
    isBestSeller: true,
    name: {
      uz: "Antratsit Metallik (To'q Sparkle)",
      ru: "Антрацит Металлик (Тёмный Sparkle)",
      en: "Sparkling Anthracite Metallic"
    },
    code: "MET-7021",
    colorHex: "#2F353B",
    bgGradient: "linear-gradient(135deg, #434c54 0%, #2b3036 50%, #1a1e22 100%)",
    texture: {
      uz: "Mayda metallik zarrali yaltiroqlik",
      ru: "Мелкозернистый металлический блеск",
      en: "Fine metallic sparkle"
    },
    finish: {
      uz: "Yarim mat / Yaltiroq",
      ru: "Полуматовый / Глянец",
      en: "Semi-matte / Glossy"
    },
    coating: {
      uz: "PVDF Metallik",
      ru: "PVDF Металлик",
      en: "PVDF Metallic"
    },
    application: {
      uz: "High-Tech kottedjlar, naveslar va biznes markazlar",
      ru: "Хай-тек коттеджи, навесы и бизнес-центры",
      en: "High-tech villas, canopies, and business centers"
    }
  },
  {
    id: "met-champagne",
    category: "metallic",
    name: {
      uz: "Shampan Oltini (Champagne Gold)",
      ru: "Шампань Золото (Champagne Gold)",
      en: "Champagne Metallic Gold"
    },
    code: "MET-1035",
    colorHex: "#C5A059",
    bgGradient: "linear-gradient(135deg, #e5c687 0%, #c5a059 52%, #9a7532 100%)",
    texture: {
      uz: "Oltinsimon nozik porlash",
      ru: "Золотистое благородное сияние",
      en: "Refined metallic gold glow"
    },
    finish: {
      uz: "Metallik yaltiroq",
      ru: "Металлик глянец",
      en: "Metallic glossy"
    },
    coating: {
      uz: "PVDF Premium",
      ru: "PVDF Премиум",
      en: "PVDF Premium"
    },
    application: {
      uz: "Savdo majmualari, mehmonxona fasadlari va ustunlar",
      ru: "Торговые центры, фасады гостиниц и колонны",
      en: "Shopping centers, hotel facades, and columns"
    }
  },
  {
    id: "met-silver",
    category: "metallic",
    name: {
      uz: "Kumush Metallik (Silver Metallic)",
      ru: "Серебристый Металлик (Silver)",
      en: "Architectural Silver Metallic"
    },
    code: "RAL 9006",
    colorHex: "#A5A9B4",
    bgGradient: "linear-gradient(135deg, #d3d7e0 0%, #a5a9b4 50%, #7a7f8c 100%)",
    texture: {
      uz: "Klassik silliq kumush metallik",
      ru: "Классический серебристый металлик",
      en: "Classic smooth silver metallic"
    },
    finish: {
      uz: "Yarim yaltiroq",
      ru: "Полуглянцевый",
      en: "Semi-glossy"
    },
    coating: {
      uz: "PVDF / Poliester",
      ru: "PVDF / Полиэстер",
      en: "PVDF / Polyester"
    },
    application: {
      uz: "Ofis binolari, avtosalonlar va zamonaviy do'konlar",
      ru: "Офисные здания, автосалоны и современные магазины",
      en: "Office buildings, showrooms, and modern stores"
    }
  },
  {
    id: "met-bronze",
    category: "metallic",
    name: {
      uz: "To'q Bronza Metallik (Dark Bronze)",
      ru: "Тёмная Бронза Металлик (Bronze)",
      en: "Architectural Dark Bronze"
    },
    code: "MET-8022",
    colorHex: "#4B3B33",
    bgGradient: "linear-gradient(135deg, #685349 0%, #47372f 52%, #291f1a 100%)",
    texture: {
      uz: "Chuqur bronza tovlanishi",
      ru: "Глубокий бронзовый перелив",
      en: "Deep bronze shimmer"
    },
    finish: {
      uz: "Yarim mat metallik",
      ru: "Полуматовый металлик",
      en: "Semi-matte metallic"
    },
    coating: {
      uz: "PVDF Metallik",
      ru: "PVDF Металлик",
      en: "PVDF Metallic"
    },
    application: {
      uz: "Darvozaxona peshtogi, rom hoshiyalari va premium fasadlar",
      ru: "Въездные порталы, обрамление окон и премиум фасады",
      en: "Gate portals, window trim, and premium facades"
    }
  },

  // --- 3. KLASSIK RAL (BOZORDAGI ASOSIY TUNIKABOND VA PROFNASTIL RANGLARI) ---
  {
    id: "ral-graphite",
    category: "ral",
    isBestSeller: true,
    name: {
      uz: "Mokriy Asfalt / To'q Grafit",
      ru: "Мокрый Асфальт / Тёмный Графит",
      en: "Anthracite Graphite Gray"
    },
    code: "RAL 7016",
    colorHex: "#383E42",
    bgGradient: "linear-gradient(135deg, #4b5258 0%, #383e42 52%, #23272a 100%)",
    texture: {
      uz: "Silliq / Mat qoplama (Bozorda №1)",
      ru: "Гладкий / Матовый (Хит продаж)",
      en: "Smooth / Matte (#1 bestseller)"
    },
    finish: {
      uz: "Mat / Yarim mat",
      ru: "Матовый / Полуматовый",
      en: "Matte / Semi-matte"
    },
    coating: {
      uz: "Poliester / Mat Barxat",
      ru: "Полиэстер / Матовый Бархат",
      en: "Polyester / Matte Velvet"
    },
    application: {
      uz: "Naveslar, zamonaviy tomlar, fasad va darvozaxonalar",
      ru: "Навесы, современные крыши, фасады и ворота",
      en: "Canopies, modern roofs, facades, and gatehouses"
    }
  },
  {
    id: "ral-ash-gray",
    category: "ral",
    name: {
      uz: "Kulrang Grafit (Graphite Grey)",
      ru: "Серый Графит (Graphite Grey)",
      en: "Slate Graphite Grey"
    },
    code: "RAL 7024",
    colorHex: "#474A51",
    bgGradient: "linear-gradient(135deg, #5d616a 0%, #474a51 52%, #31343a 100%)",
    texture: {
      uz: "Silliq kulrang arxitektura rangi",
      ru: "Гладкий графитово-серый оттенок",
      en: "Smooth slate-gray finish"
    },
    finish: {
      uz: "Mat / Yaltiroq",
      ru: "Матовый / Глянцевый",
      en: "Matte / Glossy"
    },
    coating: {
      uz: "Poliester",
      ru: "Полиэстер",
      en: "Polyester"
    },
    application: {
      uz: "Kottedj tomlari, tarnov va fasad panellari",
      ru: "Кровля коттеджей, водостоки и фасадные панели",
      en: "Villa roofs, gutters, and facade panels"
    }
  },
  {
    id: "ral-chocolate",
    category: "ral",
    isBestSeller: true,
    name: {
      uz: "Shokolad Jigarrang (Chocolate Brown)",
      ru: "Шоколадный Коричневый (Chocolate)",
      en: "Chocolate Brown"
    },
    code: "RAL 8017",
    colorHex: "#45322E",
    bgGradient: "linear-gradient(135deg, #5e443e 0%, #45322e 52%, #2c1e1b 100%)",
    texture: {
      uz: "Klassik to'q shokolad rangi",
      ru: "Классический шоколадный оттенок",
      en: "Classic deep chocolate"
    },
    finish: {
      uz: "Mat / Yaltiroq",
      ru: "Матовый / Глянец",
      en: "Matte / Glossy"
    },
    coating: {
      uz: "Poliester / Viking Mat",
      ru: "Полиэстер / Матовый",
      en: "Polyester / Matte"
    },
    application: {
      uz: "Hovli tomlari, karniz, naves va darvoza bezaklari",
      ru: "Кровля домов, карнизы, навесы и отделка ворот",
      en: "House roofs, cornices, canopies, and gate trims"
    }
  },
  {
    id: "ral-black",
    category: "ral",
    isBestSeller: true,
    name: {
      uz: "Mat Qora (Jet Black)",
      ru: "Чёрный Матовый (Jet Black)",
      en: "Matte Jet Black"
    },
    code: "RAL 9005",
    colorHex: "#1A1C20",
    bgGradient: "linear-gradient(135deg, #2d3036 0%, #1a1c20 52%, #0d0e11 100%)",
    texture: {
      uz: "Chuqur qora barxat/silliq yuzasi",
      ru: "Глубокая чёрная матовая поверхность",
      en: "Deep matte black surface"
    },
    finish: {
      uz: "Super Mat",
      ru: "Супер Матовый",
      en: "Super Matte"
    },
    coating: {
      uz: "Mat Poliester / PVDF",
      ru: "Матовый Полиэстер / PVDF",
      en: "Matte Polyester / PVDF"
    },
    application: {
      uz: "Loft va High-Tech fasadlar, koziryok va ustunlar",
      ru: "Лофт и Хай-тек фасады, козырьки и колонны",
      en: "Loft & High-Tech facades, awnings, and pillars"
    }
  },
  {
    id: "ral-white",
    category: "ral",
    isBestSeller: true,
    name: {
      uz: "Sof Oq (Signal White)",
      ru: "Сигнальный Белый (Signal White)",
      en: "Signal White"
    },
    code: "RAL 9003",
    colorHex: "#F4F4F4",
    bgGradient: "linear-gradient(135deg, #ffffff 0%, #f1f3f5 55%, #dcdfe4 100%)",
    texture: {
      uz: "Silliq toza oq qoplama",
      ru: "Гладкое чисто-белое покрытие",
      en: "Smooth crisp white coating"
    },
    finish: {
      uz: "Yaltiroq / Mat",
      ru: "Глянцевый / Матовый",
      en: "Glossy / Matte"
    },
    coating: {
      uz: "Poliester / PVDF",
      ru: "Полиэстер / PVDF",
      en: "Polyester / PVDF"
    },
    application: {
      uz: "Shiftlar (sofit), karniz, klinikalar va do'kon fasadlari",
      ru: "Потолки (софиты), карнизы, клиники и фасады",
      en: "Ceilings (soffits), cornices, clinics, and facades"
    }
  },
  {
    id: "ral-ivory",
    category: "ral",
    isBestSeller: true,
    name: {
      uz: "Qaymoq Rang / Fil Suyagi (Light Ivory)",
      ru: "Молочный / Слоновая Кость (Ivory)",
      en: "Cream Ivory (Light Ivory)"
    },
    code: "RAL 1015",
    colorHex: "#E6D2B5",
    bgGradient: "linear-gradient(135deg, #f3e4cc 0%, #e6d2b5 52%, #cdb490 100%)",
    texture: {
      uz: "Issiq krem rangli silliq yuza",
      ru: "Тёплый бежево-кремовый оттенок",
      en: "Warm cream smooth surface"
    },
    finish: {
      uz: "Yarim yaltiroq / Mat",
      ru: "Полуглянцевый / Матовый",
      en: "Semi-glossy / Matte"
    },
    coating: {
      uz: "Poliester / PVDF",
      ru: "Полиэстер / PVDF",
      en: "Polyester / PVDF"
    },
    application: {
      uz: "Klassik hovli uylari, ayvon shiftlari va karnizlar",
      ru: "Классические коттеджи, потолки веранд и карнизы",
      en: "Classic villas, veranda ceilings, and cornices"
    }
  },
  {
    id: "ral-cherry",
    category: "ral",
    name: {
      uz: "Olcha Qizil / Bordo (Wine Red)",
      ru: "Спелая Вишня / Бордо (Wine Red)",
      en: "Burgundy Wine Red"
    },
    code: "RAL 3005",
    colorHex: "#5E1D21",
    bgGradient: "linear-gradient(135deg, #7e282e 0%, #5e1d21 52%, #3f1013 100%)",
    texture: {
      uz: "To'q olcha rangli himoya qoplamasi",
      ru: "Насыщенный вишнёво-бордовый цвет",
      en: "Deep burgundy finish"
    },
    finish: {
      uz: "Yaltiroq / Yarim mat",
      ru: "Глянцевый / Полуматовый",
      en: "Glossy / Semi-matte"
    },
    coating: {
      uz: "Poliester",
      ru: "Полиэстер",
      en: "Polyester"
    },
    application: {
      uz: "Hovli tomlari, cherepitsa, karniz va darvoza romlari",
      ru: "Кровля домов, металлочерепица, карнизы и ворота",
      en: "Residential roofs, metal tiles, cornices, and gates"
    }
  },
  {
    id: "ral-green",
    category: "ral",
    name: {
      uz: "To'q Yashil (Moss Green)",
      ru: "Тёмно-Зелёный (Зелёный Мох)",
      en: "Deep Moss Green"
    },
    code: "RAL 6005",
    colorHex: "#1D4230",
    bgGradient: "linear-gradient(135deg, #2b5c44 0%, #1d4230 52%, #11291d 100%)",
    texture: {
      uz: "Boy zumrad-yashil silliq yuza",
      ru: "Глубокий изумрудно-зелёный оттенок",
      en: "Deep emerald-green surface"
    },
    finish: {
      uz: "Yaltiroq / Mat",
      ru: "Глянцевый / Матовый",
      en: "Glossy / Matte"
    },
    coating: {
      uz: "Poliester",
      ru: "Полиэстер",
      en: "Polyester"
    },
    application: {
      uz: "Tom yopish, devor to'siq (zabor) va naveslar",
      ru: "Кровля, заборы из профнастила и навесы",
      en: "Roofing, perimeter fences, and canopies"
    }
  },

  // --- 4. GRANIT & OYNA (SPECIAL ARCHITECTURAL FINISHES) ---
  {
    id: "special-mirror",
    category: "special",
    name: {
      uz: "Oyna Kumush (Mirror Silver)",
      ru: "Зеркальный Хром (Mirror Silver)",
      en: "Architectural Mirror Silver"
    },
    code: "SPEC-MR01",
    colorHex: "#E5E7EB",
    bgGradient: "linear-gradient(135deg, #ffffff 0%, #b5bcc7 45%, #f8fafc 72%, #8e96a3 100%)",
    texture: {
      uz: "100% Kumush oyna yuzasi",
      ru: "100% Зеркальная хромированная поверхность",
      en: "100% Mirror chrome finish"
    },
    finish: {
      uz: "Super Yaltiroq Xrom",
      ru: "Супер Глянцевый Хром",
      en: "Super Glossy Chrome"
    },
    coating: {
      uz: "Anodlangan alyumin qatlam",
      ru: "Анодированный алюминиевый слой",
      en: "Anodized aluminum layer"
    },
    application: {
      uz: "Fasad dekorlari, reklama peshtoqlari, ustunlar",
      ru: "Фасадный декор, рекламные фризы, колонны",
      en: "Facade decor, signage fascias, columns"
    }
  },
  {
    id: "special-mirror-gold",
    category: "special",
    name: {
      uz: "Oltin Oyna (Mirror Gold)",
      ru: "Зеркальное Золото (Mirror Gold)",
      en: "Architectural Mirror Gold"
    },
    code: "SPEC-MG02",
    colorHex: "#D4AF37",
    bgGradient: "linear-gradient(135deg, #fff0b8 0%, #d4af37 45%, #f7dc79 72%, #9d7918 100%)",
    texture: {
      uz: "Oltin oyna effekti",
      ru: "Эффект золотого зеркала",
      en: "Reflective gold mirror effect"
    },
    finish: {
      uz: "Super Yaltiroq Oltin",
      ru: "Супер Глянцевое Золото",
      en: "Super Glossy Gold"
    },
    coating: {
      uz: "Anodlangan premium qatlam",
      ru: "Анодированный премиум слой",
      en: "Anodized premium layer"
    },
    application: {
      uz: "To'yxona, restoran, mehmonxona va hashamatli kirish arkalari",
      ru: "Банкетные залы, рестораны, отели и парадные арки",
      en: "Banquet halls, restaurants, hotels, and grand arches"
    }
  },
  {
    id: "special-black-granite",
    category: "special",
    name: {
      uz: "Qora Granit (Black Granite)",
      ru: "Чёрный Гранит (Black Granite)",
      en: "Black Granite Texture"
    },
    code: "SPEC-GR03",
    colorHex: "#22252A",
    bgGradient: "radial-gradient(circle at 22% 28%, rgba(255,255,255,0.22) 1px, transparent 2px), radial-gradient(circle at 68% 65%, rgba(200,210,220,0.2) 1.5px, transparent 3px), radial-gradient(circle at 45% 80%, rgba(255,255,255,0.16) 1px, transparent 2px), linear-gradient(135deg, #32373f 0%, #22252a 55%, #121417 100%)",
    texture: {
      uz: "Tabiiy qora granit tosh teksturasi",
      ru: "Текстура натурального чёрного гранита",
      en: "Natural black granite stone texture"
    },
    finish: {
      uz: "Toshsimon Mat / Strukturali",
      ru: "Каменный Матовый / Структурный",
      en: "Stone Matte / Textured"
    },
    coating: {
      uz: "PVDF 3-qavat Tosh Effekti",
      ru: "PVDF 3-слойный Каменный Эффект",
      en: "3-layer Stone PVDF"
    },
    application: {
      uz: "Binoning pastki sokol qismi, ustunlar va biznes fasadlar",
      ru: "Цоколь зданий, колонны и коммерческие фасады",
      en: "Building plinths, pillars, and commercial facades"
    }
  },
  {
    id: "special-white-marble",
    category: "special",
    name: {
      uz: "Oq Marmar (White Marble)",
      ru: "Белый Мрамор (Carrara Marble)",
      en: "Carrara White Marble"
    },
    code: "SPEC-GR04",
    colorHex: "#EAEAE6",
    bgGradient: "linear-gradient(118deg, rgba(140,145,155,0.18) 12%, transparent 26%, rgba(120,126,136,0.14) 48%, transparent 62%), linear-gradient(135deg, #fafaf8 0%, #eaeae4 55%, #d6d6cf 100%)",
    texture: {
      uz: "Oq marmar tomirli hashamatli yuza",
      ru: "Поверхность белого мрамора с прожилками",
      en: "Veined white marble finish"
    },
    finish: {
      uz: "Silliq Yarim Yaltiroq",
      ru: "Гладкий Полуглянцевый",
      en: "Smooth Semi-Glossy"
    },
    coating: {
      uz: "PVDF Tosh Effekti",
      ru: "PVDF Каменный Эффект",
      en: "Stone Effect PVDF"
    },
    application: {
      uz: "Villa fasadlari, resepshn va zamonaviy ustunlar",
      ru: "Фасады вилл, ресепшн и современные колонны",
      en: "Villa facades, reception walls, and modern columns"
    }
  }
];
