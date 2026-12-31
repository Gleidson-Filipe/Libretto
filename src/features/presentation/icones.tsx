import { type ButtonHTMLAttributes } from "react";
import { ArrowRight, Bot, Briefcase, Clapperboard, Clock, House, icons, Laptop, Leaf, Lightbulb, Megaphone, MessageCircle, Share2, ShoppingCart, Smile, type LucideIcon } from "lucide-react";
import { brandIcon, brandOf, brandVars, type BrandId } from "./brands";
import { plain, Themed } from "./Themed";

/**
 * Ícones da Biblioteca, por tema: as marcas primeiro, depois os desenhos com as palavras em português que os
 * acham. O nome é o do lucide, que às vezes muda entre versões: nome que não existe mais é erro de compilação.
 */
type Name = keyof typeof icons;
const groups: { title: string; icon: LucideIcon; brands: BrandId[]; list: [Name, string][] }[] = [
  { title: "Redes sociais", icon: Share2, brands: ["youtube", "youtubeshorts", "instagram", "facebook", "tiktok", "x", "threads", "linkedin", "kuaishou", "pinterest", "snapchat", "reddit", "bluesky", "tumblr", "twitch", "kick", "discord", "quora", "medium", "substack", "patreon"], list: [
    ["ThumbsUp", "gostei curtir"], ["ThumbsDown", "não gostei"], ["Share2", "compartilhar"], ["Bell", "sino notificação"], ["BellOff", "silenciar notificação"], ["Bookmark", "marcador salvar"], ["AtSign", "arroba"], ["Radio", "rádio transmissão"], ["Eye", "olho ver"], ["EyeOff", "escondido não ver"], ["Hash", "hashtag jogo da velha"], ["UserPlus", "seguir novo seguidor inscrito"], ["SquarePlay", "vídeo post reels"],
  ] },
  { title: "Marketing", icon: Megaphone, brands: ["meta", "googleads", "googleanalytics", "googletagmanager", "googlesearchconsole", "mailchimp", "hubspot", "semrush", "hootsuite", "buffer", "linktree", "zapier", "n8n", "make"], list: [
    ["Megaphone", "anúncio megafone"], ["Target", "alvo meta foco"], ["Funnel", "funil filtro"], ["MousePointerClick", "clique"], ["Magnet", "ímã atração"], ["TrendingUp", "subir crescer alta"], ["TrendingDown", "cair queda baixa"], ["ChartLine", "gráfico linha"], ["ChartColumn", "gráfico barras"], ["ChartPie", "gráfico pizza"], ["Rocket", "foguete lançamento"], ["UserSearch", "público pesquisa"], ["AppWindow", "página site popup janela"], ["Mails", "sequência de e-mails"], ["Split", "teste a/b caminhos divisão"], ["BadgeCheck", "garantia verificado selo"],
  ] },
  { title: "Conversas", icon: MessageCircle, brands: ["whatsapp", "telegram", "messenger", "gmail", "zoom", "googlemeet", "slack", "calendly"], list: [
    ["MessageCircle", "mensagem conversa"], ["MessagesSquare", "conversas debate"], ["Mail", "email carta"], ["Phone", "telefone ligação"], ["PhoneOff", "desligar telefone"], ["Mic", "microfone voz"], ["MicOff", "mudo silêncio"], ["Video", "vídeo filmar"], ["Send", "enviar"], ["Quote", "aspas citação"], ["Languages", "idioma tradução"], ["Newspaper", "jornal notícia"],
  ] },
  { title: "Compras e dinheiro", icon: ShoppingCart, brands: ["shopify", "shopee", "amazon", "mercadopago", "pix", "nubank", "picpay", "paypal", "stripe", "visa", "mastercard", "applepay", "googlepay", "bitcoin", "ifood", "uber", "airbnb"], list: [
    ["ShoppingCart", "compra carrinho"], ["ShoppingBag", "sacola compra"], ["DollarSign", "dinheiro preço"], ["Banknote", "nota dinheiro"], ["Coins", "moedas"], ["CreditCard", "cartão de crédito"], ["Wallet", "carteira"], ["PiggyBank", "poupança cofrinho"], ["Receipt", "recibo conta"], ["Percent", "porcentagem desconto juros"], ["Calculator", "calculadora conta"], ["Package", "pacote entrega"], ["Truck", "caminhão entrega"], ["Gift", "presente"], ["Tag", "etiqueta preço"], ["Ticket", "ingresso cupom entrada"], ["BadgePercent", "desconto promoção oferta"],
  ] },
  { title: "IA e aplicativos", icon: Bot, brands: ["openai", "claude", "googlegemini", "perplexity", "githubcopilot", "elevenlabs", "canva", "figma", "adobephotoshop", "adobepremierepro", "adobeaftereffects", "davinciresolve", "obsstudio", "notion", "trello", "google", "googlechrome", "googledrive", "googlecalendar", "googlemaps", "googletranslate", "apple", "android", "googleplay", "appstore", "linux", "github", "wordpress", "wikipedia"], list: [
    ["Bot", "robô inteligência artificial"],
  ] },
  { title: "Tecnologia", icon: Laptop, brands: [], list: [
    ["Smartphone", "celular telefone"], ["Laptop", "computador notebook"], ["Monitor", "tela monitor"], ["Tablet", "tablet"], ["Tv", "televisão"], ["Keyboard", "teclado"], ["Mouse", "mouse"], ["Headphones", "fone de ouvido"], ["Camera", "câmera foto"], ["Wifi", "internet wifi"], ["WifiOff", "sem internet"], ["Bluetooth", "bluetooth"], ["Battery", "bateria"], ["BatteryLow", "bateria fraca cansaço"], ["Plug", "tomada energia"], ["Power", "ligar desligar"], ["Cpu", "processador chip"], ["Database", "banco de dados"], ["Server", "servidor"], ["Code", "código programação"], ["Terminal", "terminal"], ["Bug", "defeito inseto"], ["QrCode", "qr code"], ["Gamepad2", "jogo videogame"], ["Satellite", "satélite"],
  ] },
  { title: "Arte e mídia", icon: Clapperboard, brands: ["spotify", "netflix", "primevideo", "hbomax", "deezer", "soundcloud", "applemusic", "applepodcasts", "steam", "playstation", "nintendoswitch", "duolingo", "goodreads"], list: [
    ["Palette", "paleta arte cor"], ["Brush", "pincel"], ["EighthNotes", "música nota"], ["Clapperboard", "cinema claquete"], ["Film", "filme"], ["Image", "imagem foto"], ["Theater", "teatro máscara"], ["Play", "tocar play"], ["Pause", "pausa"], ["Dices", "dados sorte acaso"],
  ] },
  { title: "Pessoas e emoções", icon: Smile, brands: [], list: [
    ["User", "pessoa"], ["Users", "pessoas grupo equipe"], ["Baby", "bebê filho criança"], ["Person", "corpo pessoa em pé"], ["PersonRunning", "correr corrida pressa"], ["PersonWalking", "andar caminhar"], ["PersonSitting", "sentado parado"], ["Handshake", "acordo aperto de mão"], ["HeartHandshake", "ajuda cuidado"], ["FaceSlightlySmiling", "feliz sorriso"], ["FaceGrinning", "riso alegria"], ["FaceNeutral", "indiferente tédio"], ["FaceSlightlyFrowning", "triste tristeza"], ["FaceAngry", "raiva bravo"], ["Brain", "cérebro mente"], ["Heart", "coração amor saúde"], ["HeartCrack", "coração partido separação"], ["Ear", "ouvir ouvido"], ["Hand", "mão pare"], ["Footprints", "passos pegadas"], ["FingerprintPattern", "digital identidade"], ["Crown", "coroa rei"], ["Skull", "caveira morte"], ["Ghost", "fantasma"],
  ] },
  { title: "Trabalho e estudo", icon: Briefcase, brands: [], list: [
    ["Briefcase", "trabalho emprego"], ["Building", "empresa prédio"], ["Factory", "fábrica indústria"], ["Store", "loja comércio"], ["Presentation", "apresentação palestra"], ["ClipboardList", "tarefas prancheta"], ["FileText", "documento arquivo"], ["Folder", "pasta"], ["Paperclip", "anexo clipe"], ["PenLine", "escrever caneta"], ["Printer", "impressora"], ["Archive", "arquivar caixa"], ["Book", "livro"], ["BookOpen", "leitura ler livro aberto"], ["GraduationCap", "estudo formatura"], ["School", "escola"], ["Library", "biblioteca livros"], ["Lightbulb", "ideia lâmpada"], ["Puzzle", "quebra-cabeça peça"], ["Microscope", "microscópio pesquisa"], ["FlaskConical", "ciência experimento"], ["Atom", "átomo física"], ["Dna", "dna genética"],
  ] },
  { title: "Tempo", icon: Clock, brands: [], list: [
    ["Clock", "relógio tempo hora"], ["AlarmClock", "despertador acordar"], ["Timer", "cronômetro"], ["Hourglass", "ampulheta tempo espera"], ["Calendar", "calendário data"], ["CalendarCheck", "dia marcado"], ["CalendarX", "dia cancelado folga"], ["RotateCcwClock", "histórico passado"], ["Sunrise", "manhã nascer do sol"], ["Sunset", "tarde pôr do sol"], ["Sun", "sol dia"], ["Moon", "lua noite"],
  ] },
  { title: "Casa e vida", icon: House, brands: [], list: [
    ["House", "casa"], ["Bed", "cama sono dormir"], ["Bath", "banho banheira"], ["Sofa", "sofá descanso"], ["Lamp", "abajur luz"], ["DoorOpen", "porta aberta saída"], ["DoorClosed", "porta fechada"], ["Key", "chave"], ["Lock", "cadeado fechado"], ["LockOpen", "cadeado aberto"], ["Coffee", "café"], ["Beer", "cerveja"], ["Wine", "vinho taça"], ["Utensils", "comida talheres refeição"], ["Pizza", "pizza"], ["Apple", "maçã fruta"], ["Cake", "bolo aniversário"], ["Shirt", "roupa camiseta"], ["Glasses", "óculos"], ["Dumbbell", "academia exercício"], ["PersonCycling", "bicicleta pedalar"], ["Pill", "remédio comprimido"], ["Stethoscope", "médico saúde"], ["Syringe", "vacina injeção"], ["Cigarette", "cigarro vício"], ["Dog", "cachorro"], ["Cat", "gato"],
  ] },
  { title: "Natureza e lugares", icon: Leaf, brands: [], list: [
    ["Cloud", "nuvem"], ["CloudRain", "chuva"], ["CloudLightning", "tempestade raio"], ["Snowflake", "neve frio"], ["Wind", "vento"], ["Droplet", "gota água"], ["Flame", "fogo calor"], ["Zap", "raio energia"], ["Leaf", "folha natureza"], ["TreePine", "árvore"], ["Sprout", "broto começo crescer"], ["Flower", "flor"], ["Mountain", "montanha"], ["WavesHorizontal", "ondas mar"], ["Bird", "pássaro"], ["Fish", "peixe"], ["Rabbit", "coelho rápido"], ["Turtle", "tartaruga devagar"], ["Globe", "mundo internet"], ["Earth", "terra planeta"], ["MapPin", "lugar local"], ["Map", "mapa"], ["Compass", "bússola direção"], ["Car", "carro"], ["Bus", "ônibus"], ["TrainFront", "trem metrô"], ["Plane", "avião viagem"], ["Ship", "navio"], ["Luggage", "mala viagem"], ["Tent", "barraca acampar"], ["Landmark", "governo banco museu"], ["Church", "igreja religião"], ["Hospital", "hospital"],
  ] },
  { title: "Sinais e ideias", icon: Lightbulb, brands: [], list: [
    ["Check", "certo sim"], ["X", "errado não"], ["CircleQuestionMark", "pergunta dúvida"], ["TriangleExclamationPoint", "alerta perigo atenção"], ["Info", "informação"], ["Ban", "proibido"], ["ShieldCheck", "seguro protegido"], ["Shield", "escudo proteção"], ["Star", "estrela favorito"], ["Sparkles", "brilho novidade mágica"], ["Trophy", "troféu vitória"], ["Medal", "medalha"], ["Award", "prêmio"], ["Flag", "bandeira"], ["Scale", "balança justiça equilíbrio"], ["Gavel", "lei juiz martelo"], ["Anchor", "âncora"], ["Link", "ligação corrente"], ["LinkBroken", "ligação rompida"], ["Bomb", "bomba"], ["Sword", "espada luta"], ["Hammer", "martelo construir"], ["Wrench", "ferramenta conserto"], ["Settings", "engrenagem ajustes"], ["Scissors", "tesoura cortar"], ["Trash", "lixo apagar"], ["Search", "lupa buscar"], ["Infinity", "infinito"],
  ] },
  { title: "Setas e contas", icon: ArrowRight, brands: [], list: [
    ["ArrowRight", "seta direita"], ["ArrowLeft", "seta esquerda"], ["ArrowUp", "seta cima"], ["ArrowDown", "seta baixo"], ["ArrowLeftRight", "troca ida e volta"], ["CornerDownRight", "seta virar"], ["RefreshCw", "recomeçar ciclo"], ["Repeat", "repetir hábito"], ["Shuffle", "misturar aleatório"], ["Plus", "mais somar"], ["Minus", "menos"], ["Equal", "igual"],
  ] },
];
type Item = { name: string; words: string; find: string; brand?: boolean };
const themes = groups.map((g) => ({
  title: g.title, icon: g.icon,
  items: [
    ...g.brands.map((id): Item => ({ name: brandIcon(id), words: brandOf(brandIcon(id))!.name, find: plain(`${brandOf(brandIcon(id))!.name} ${id} ${g.title}`), brand: true })),
    ...g.list.map(([name, words]): Item => ({ name, words, find: plain(`${words} ${g.title}`) })),
  ],
}));
const listed = new Set(themes.flatMap((t) => t.items.map((i) => i.name)));

export function LibraryIcon({ name, size, stroke }: { name: string; /** Número em px ou medida do CSS. */ size: number | string; stroke?: number }) {
  const brand = brandOf(name);
  if (brand) return <svg width={size} height={size} viewBox="0 0 24 24" style={{ fill: "currentColor", stroke: "none" }} aria-hidden="true"><path d={brand.path} /></svg>;
  const C = icons[name as Name];
  return C ? <C size={size} strokeWidth={stroke} aria-hidden="true" /> : null;
}

/** Busca, temas e grade de ícones. `props` diz o que cada um faz ao ser clicado ou arrastado. */
export function IconFinder({ props, value }: { props: (name: string) => ButtonHTMLAttributes<HTMLButtonElement>; value?: string }) {
  const cell = ({ name, words, brand }: Pick<Item, "name" | "words" | "brand">) => (
    <button key={name} type="button" className={brand ? "brand" : undefined} style={brandVars(name)} title={words} aria-label={words} aria-pressed={value === undefined ? undefined : value === name} {...props(name)}>
      <span className="mark"><LibraryIcon name={name} size={20} /></span>{brand && <span className="name">{words}</span>}
    </button>
  );
  const cells = (items: Item[]) => {
    const [brands, plains] = [items.filter((i) => i.brand), items.filter((i) => !i.brand)];
    return <>{brands.length > 0 && <div className="pv-iconlist brands">{brands.map(cell)}</div>}{plains.length > 0 && <div className="pv-iconlist">{plains.map(cell)}</div>}</>;
  };
  return (
    <Themed
      themes={themes} what="ícone" cells={cells} empty="Em inglês a busca alcança mais ícones."
      extra={(q) => {
        // Fora da lista, os outros ícones do pacote só têm nome em inglês.
        const others = q.length > 2 ? Object.keys(icons).filter((n) => !listed.has(n) && n.toLowerCase().includes(q.replace(/\s+/g, ""))).slice(0, 60) : [];
        return others.length > 0 && <div className="pv-iconlist">{others.map((name) => cell({ name, words: name.replace(/([a-z])([A-Z0-9])/g, "$1 $2") }))}</div>;
      }}
    />
  );
}
