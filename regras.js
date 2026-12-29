/* Regras do Kit Reforma Tributária. Base conferida em 29/12/2026.
   Em todas as tabelas por CNAE vale o prefixo mais longo que combina com o código. */
var KIT = (function () {
  const CBS = 10.4, IBS = 0.1;

  /* ---------- 1. Tratamento da CBS e do IBS ---------- */
  // red = % de redução da alíquota; null = não há um percentual único
  const TRAT = {
    padrao: { t: 'Alíquota padrão', red: 0, base: 'LC 214/2025, arts. 14 a 20, 344 e 347',
      d: 'Não há redução específica para esta atividade. Sobre cada venda incide a alíquota cheia, com direito a crédito das compras tributadas usadas na atividade.' },
    prof30: { t: 'Redução de 30% para profissão regulamentada', red: 30, base: 'LC 214/2025, art. 127',
      d: 'Vale para as 18 profissões da lista quando o serviço está ligado à habilitação dos sócios. A pessoa jurídica precisa cumprir as condições do art. 127: sócios habilitados, sem sócio pessoa jurídica, sem ser sócia de outra empresa e serviço prestado diretamente pelos sócios, com auxiliares permitidos.',
      c: 'Confira o contrato social antes de aplicar a redução. Se faltar uma condição, a alíquota é a padrão.' },
    saude60: { t: 'Redução de 60% para serviços de saúde', red: 60, base: 'LC 214/2025, arts. 128, II, e 130 e Anexo III',
      d: 'A redução depende do código NBS do serviço, que precisa estar no Anexo III. Valores glosados por plano de saúde e não pagos ficam fora da base.',
      c: 'Procedimentos fora do Anexo III, venda de produtos e aluguel de salas seguem a regra própria de cada um.' },
    saudeCond: { t: 'Redução de 60%, se o serviço estiver no Anexo III', red: 60, cond: 1, base: 'LC 214/2025, art. 130 e Anexo III',
      d: 'Nem todo serviço deste CNAE está na lista de saúde da lei. Localize a NBS do serviço no Anexo III; se não estiver lá, use a alíquota padrão.' },
    edu60: { t: 'Redução de 60% para serviços de educação', red: 60, base: 'LC 214/2025, arts. 128, I, e 129 e Anexo II',
      d: 'Alcança as etapas de ensino do Anexo II: infantil, fundamental, médio, técnico e superior.',
      c: 'Cantina, material didático, uniforme e aluguel de espaço ficam fora e devem ser lançados em separado.' },
    eduLivre: { t: 'Alíquota padrão para cursos livres', red: 0, cond: 1, base: 'LC 214/2025, art. 129 e Anexo II',
      d: 'Curso livre, preparatório, de idioma ou treinamento em regra não aparece no Anexo II e segue a alíquota padrão.',
      c: 'Compare a NBS do curso com o Anexo II antes de fechar o cadastro.' },
    desporto: { t: 'Redução de 30% ou de 60%, conforme o serviço', red: 30, cond: 1, base: 'LC 214/2025, arts. 127, X e § 3º, e 141, I',
      d: 'Serviço de profissional de educação física tem redução de 30%. Educação desportiva (natação, artes marciais, ioga, futebol; NBS 1.2205.12.00) tem redução de 60%.',
      c: 'Separe os planos por tipo de serviço na nota. Venda de roupas e suplementos segue a alíquota padrão.' },
    bar: { t: 'Regime específico de bares e restaurantes: redução de 40%', red: 40, base: 'LC 214/2025, arts. 273 a 276',
      d: 'Vale para alimentos preparados e bebidas não alcoólicas. A gorjeta (até 15%) e a parte retida pelo aplicativo de entrega saem da base, nas condições da lei.',
      c: 'Bebida alcoólica e mercadoria só revendida ficam fora da redução. O cliente empresa não toma crédito da refeição.' },
    hotel: { t: 'Regime específico de hotelaria e parques: redução de 40%', red: 40, base: 'LC 214/2025, arts. 277 a 283',
      d: 'O prestador toma crédito das suas compras. O hóspede ou visitante, mesmo empresa, não toma crédito.',
      c: 'Aluguel residencial por até 90 dias segue as regras da hotelaria.' },
    turismo: { t: 'Regime específico de agências de turismo: redução de 40%', red: 40, base: 'LC 214/2025, arts. 288 a 292',
      d: 'A tributação recai sobre a intermediação, com redução. Prestador e adquirente podem tomar crédito.',
      c: 'Na nota, separe a comissão dos valores repassados a hotéis e companhias.' },
    transp40: { t: 'Transporte coletivo de passageiros: redução de 40%', red: 40, base: 'LC 214/2025, arts. 284 a 287',
      d: 'Alcança o transporte coletivo intermunicipal e interestadual por rodovia, ferrovia e hidrovia e o transporte aéreo regional.',
      c: 'Fretamento e serviço sem caráter coletivo precisam de análise do contrato.' },
    transpIsento: { t: 'Transporte público coletivo urbano: isento', red: 100, base: 'LC 214/2025, art. 157',
      d: 'O transporte público rodoviário e metroviário urbano, semiurbano e metropolitano, sob concessão, permissão ou autorização, é isento de CBS e IBS.',
      c: 'Sem concessão, permissão ou autorização, não há isenção.' },
    transpZero: { t: 'Transporte urbano por trem ou barco: alíquota zero', red: 100, base: 'LC 214/2025, art. 285',
      d: 'O transporte público coletivo ferroviário e hidroviário urbano, semiurbano e metropolitano tem alíquota zero.' },
    aereo: { t: 'Alíquota padrão, com redução de 40% no aéreo regional', red: 0, cond: 1, base: 'LC 214/2025, arts. 284 a 287',
      d: 'Só o transporte aéreo regional de passageiros ou de carga tem a redução de 40%. As demais rotas seguem a alíquota padrão.' },
    carga: { t: 'Alíquota padrão no transporte de carga', red: 0, base: 'LC 214/2025, arts. 14 a 20 e 169',
      d: 'O frete dá crédito ao cliente contribuinte. A transportadora toma crédito de diesel, pneus, manutenção e pedágio usados na atividade.',
      c: 'Ao contratar caminhoneiro autônomo pessoa física, há crédito presumido (art. 169). O percentual é fixado a cada ano.' },
    imovVenda: { t: 'Regime de bens imóveis: redução de 50%', red: 50, base: 'LC 214/2025, arts. 251 a 261',
      d: 'Venda, incorporação e loteamento têm alíquota reduzida à metade. O redutor de ajuste diminui a base pelo valor do imóvel, e o redutor social abate R$ 100 mil por imóvel residencial novo.',
      c: 'Levante o valor de cada imóvel do estoque: ele define o redutor de ajuste.' },
    imovLoc: { t: 'Regime de bens imóveis: redução de 70% no aluguel', red: 70, base: 'LC 214/2025, arts. 251 a 261',
      d: 'Locação, cessão onerosa e arrendamento têm redução de 70%. No aluguel residencial, há redutor social de R$ 600 por mês por imóvel.',
      c: 'Contratos antigos podem ter regra de transição. Reúna os contratos e suas datas.' },
    imovServ: { t: 'Serviços sobre imóveis: redução de 50%', red: 50, base: 'LC 214/2025, arts. 252 e 261',
      d: 'Corretagem, intermediação e administração de imóveis entram no regime de bens imóveis, com alíquota reduzida à metade.' },
    obra: { t: 'Construção civil: redução de 50%', red: 50, base: 'LC 214/2025, arts. 252, V, e 261',
      d: 'O serviço de construção civil entra no regime de bens imóveis, com alíquota reduzida à metade e crédito dos materiais e serviços comprados.',
      c: 'Vale para serviço de obra. Conserto e manutenção sem caráter de construção seguem a alíquota padrão.' },
    flor: { t: 'Flores e plantas: alíquota zero', red: 100, base: 'LC 214/2025, art. 148 e Anexo XV',
      d: 'Plantas e produtos de floricultura do capítulo 6 da NCM, para fins ornamentais, alimentares ou medicinais, têm alíquota zero.',
      c: 'Vasos, adubos e acessórios seguem a regra própria de cada item.' },
    alimento: { t: 'Depende do produto: zero, redução de 60% ou padrão', red: null, base: 'LC 214/2025, arts. 125, 135 e 148 e Anexos I, VII e XV',
      d: 'Itens da Cesta Básica Nacional, hortaliças, frutas frescas e ovos têm alíquota zero. Os alimentos do Anexo VII têm redução de 60%. Os demais pagam a alíquota padrão.',
      c: 'A definição é pelo NCM. Revise o cadastro produto a produto e preencha o cClassTrib de cada item.' },
    horti: { t: 'Hortaliças, frutas frescas e ovos: alíquota zero', red: 100, cond: 1, base: 'LC 214/2025, art. 148 e Anexo XV',
      d: 'O produto fresco listado no Anexo XV tem alíquota zero. Produto processado pode cair na redução de 60% ou na alíquota padrão.' },
    padaria: { t: 'Depende do produto: cesta básica, padrão ou regime de restaurante', red: null, base: 'LC 214/2025, arts. 125 e 273 a 276 e Anexo I',
      d: 'O pão da cesta básica tem alíquota zero. Bolos e doces em geral seguem a alíquota padrão. O que é servido para consumo no local pode seguir o regime de bares e restaurantes, com redução de 40%.',
      c: 'Separe no caixa a venda de balcão, a revenda e o consumo no local.' },
    mercado: { t: 'Depende do produto vendido', red: null, base: 'LC 214/2025, arts. 125, 128 a 148 e Anexos I, VII, VIII e XV',
      d: 'O mesmo caixa vende itens com alíquota zero (cesta básica, hortifrúti), com redução de 60% (alimentos do Anexo VII, higiene do Anexo VIII) e com alíquota padrão.',
      c: 'O maior risco está no cadastro: NCM ou cClassTrib errado gera imposto a mais ou autuação.' },
    farma: { t: 'Medicamentos: redução de 60% ou alíquota zero', red: 60, cond: 1, base: 'LC 214/2025, arts. 133, 134 e 146',
      d: 'Medicamento registrado na Anvisa e fórmula manipulada têm redução de 60%. Os da lista oficial com alíquota zero não pagam CBS nem IBS. O Anexo XIV foi revogado pela LC 227/2026: consulte a lista vigente.',
      c: 'Cosméticos e conveniência seguem outra regra. O regime atual de PIS/Cofins monofásico vale até 28/02/2027.' },
    medico: { t: 'Dispositivos médicos: redução de 60% ou alíquota zero', red: 60, cond: 1, base: 'LC 214/2025, arts. 131, 132 e 143 e Anexos IV, V, XII e XIII',
      d: 'O benefício depende de o NCM estar nos anexos. Itens fora da lista pagam a alíquota padrão.' },
    higiene: { t: 'Depende do produto: redução de 60% ou padrão', red: null, base: 'LC 214/2025, art. 136 e Anexo VIII',
      d: 'Itens básicos de higiene e limpeza do Anexo VIII, como sabonete, creme dental, papel higiênico e água sanitária, têm redução de 60%. Perfumaria e cosméticos em geral pagam a alíquota padrão.' },
    menstrual: { t: 'Saúde menstrual: alíquota zero', red: 100, base: 'LC 214/2025, art. 143 e seguintes',
      d: 'Absorventes, calcinhas absorventes e coletores menstruais têm alíquota zero, observados os requisitos da lei.' },
    insumoAgro: { t: 'Insumos agropecuários: redução de 60%', red: 60, cond: 1, base: 'LC 214/2025, art. 138 e Anexo IX',
      d: 'Adubos, defensivos, sementes, mudas, vacinas veterinárias e rações do Anexo IX têm redução de 60%, com diferimento em algumas vendas a produtor rural.',
      c: 'Produto fora do Anexo IX, como ração para animais domésticos, paga a alíquota padrão.' },
    agro: { t: 'Produto rural in natura: redução de 60%', red: 60, cond: 1, base: 'LC 214/2025, arts. 137, 148 e 164 a 168',
      d: 'Produto agropecuário, pesqueiro ou florestal in natura tem redução de 60%. Hortaliças, frutas frescas e ovos têm alíquota zero.',
      c: 'Produtor com receita anual abaixo de R$ 3,6 milhões pode ficar fora da CBS e do IBS. Quem compra dele toma crédito presumido.' },
    agroServ: { t: 'Serviço ao campo: redução de 60%, se estiver na lista', red: 60, cond: 1, base: 'LC 214/2025, art. 138 e Anexo IX',
      d: 'Parte dos serviços agropecuários está no Anexo IX, com redução de 60%. Os demais pagam a alíquota padrão.' },
    comb: { t: 'Combustíveis: cobrança única por litro ou quilo', red: null, base: 'LC 214/2025, arts. 172 a 180',
      d: 'CBS e IBS são cobrados uma só vez, por unidade de medida, na etapa do produtor, da refinaria ou do importador.' },
    combRev: { t: 'Combustíveis: tributo já recolhido na origem', red: null, base: 'LC 214/2025, arts. 172 a 180',
      d: 'Na revenda de combustível, a CBS e o IBS já foram cobrados na etapa anterior. O posto ou a distribuidora não recolhe de novo sobre o combustível.',
      c: 'Loja de conveniência, lubrificante e serviços do posto seguem as regras de cada produto e devem ser apurados em separado.' },
    fin: { t: 'Regime específico de serviços financeiros', red: null, base: 'LC 214/2025, arts. 181 a 233',
      d: 'A base é a margem da operação, com deduções próprias, e a alíquota é específica do setor. Tarifas e comissões podem seguir a regra geral.',
      c: 'A apuração é informada na DeRE, a Declaração de Regimes Específicos.' },
    finAux: { t: 'Regra geral ou regime financeiro, conforme a receita', red: null, base: 'LC 214/2025, arts. 181 a 233',
      d: 'Tarifas e comissões cobradas à parte podem seguir a alíquota padrão. As operações listadas no art. 182 seguem o regime financeiro.',
      c: 'Classifique cada tipo de receita antes de março.' },
    plano: { t: 'Regime específico de planos de saúde: redução de 60%', red: 60, base: 'LC 214/2025, arts. 234 a 243',
      d: 'A base são as mensalidades menos os eventos pagos e outras deduções. A alíquota é a de referência, com redução de 60%.',
      c: 'A apuração é informada na DeRE.' },
    bets: { t: 'Regime específico de apostas e loterias', red: null, base: 'LC 214/2025, arts. 244 a 250',
      d: 'A base é a arrecadação menos os prêmios pagos e as destinações legais. O apostador não toma crédito. Também há Imposto Seletivo.' },
    cultura: { t: 'Redução de 60% para produção nacional', red: 60, cond: 1, base: 'LC 214/2025, art. 139 e Anexo X',
      d: 'Produções artísticas, culturais, de eventos, jornalísticas e audiovisuais nacionais têm redução de 60% quando a NBS está no Anexo X.',
      c: 'Publicidade, locação de equipamento e produção fora da lista pagam a alíquota padrão.' },
    livro: { t: 'Livros, jornais e periódicos: imunes', red: 100, cond: 1, base: 'Constituição, art. 150, VI, d; LC 214/2025, art. 9º',
      d: 'A venda de livros, jornais, periódicos e do papel destinado à impressão deles é imune. Publicidade, serviço editorial para terceiros e outros produtos são tributados.' },
    comunic: { t: 'Alíquota padrão, com desconto na comunicação institucional', red: 0, cond: 1, base: 'LC 214/2025, art. 140',
      d: 'Publicidade paga a alíquota padrão. Serviços de comunicação institucional para órgão público têm redução de 60%.' },
    essencial: { t: 'Alíquota padrão, com cashback ao consumidor de baixa renda', red: 0, base: 'LC 214/2025, arts. 112 a 118',
      d: 'Famílias do CadÚnico recebem de volta 100% da CBS e 20% do IBS cobrados em energia, água, esgoto, gás canalizado e telecomunicações.',
      c: 'A fatura precisa identificar o CPF do titular para a devolução funcionar.' },
    recicla: { t: 'Alíquota padrão, com crédito presumido na compra de catador', red: 0, base: 'LC 214/2025, art. 170',
      d: 'Quem compra resíduo para reciclagem de pessoa física ou cooperativa de catadores tem crédito presumido, mesmo sem imposto na compra.',
      c: 'Guarde a identificação de cada fornecedor pessoa física.' },
    usados: { t: 'Alíquota padrão, com crédito presumido na compra de usados', red: 0, base: 'LC 214/2025, art. 171',
      d: 'Na compra de bem usado de pessoa física para revenda há crédito presumido, o que na prática tributa a margem.',
      c: 'Emita nota de entrada em cada compra de pessoa física.' },
    publico: { t: 'Administração pública', red: null, base: 'Constituição, art. 150, VI, a; LC 214/2025, arts. 9º e 472 a 473',
      d: 'O serviço público típico é imune. As compras governamentais têm regra própria, com redutor de alíquota e destinação do tributo ao ente comprador.' },
    entidade: { t: 'Entidade sem fins lucrativos: imune, se cumprir os requisitos', red: null, base: 'Constituição, art. 150, VI; LC 214/2025, art. 9º; CTN, art. 14',
      d: 'Templos, partidos, sindicatos de trabalhadores e entidades de educação e assistência social sem fins lucrativos são imunes. As demais associações precisam de análise da receita.',
      c: 'A imunidade não dispensa escrituração nem declarações. Venda de produtos e aluguel pedem análise separada.' },
    condominio: { t: 'Condomínio: em regra não é contribuinte', red: null, base: 'LC 214/2025, art. 26',
      d: 'O condomínio edilício fica fora da CBS e do IBS, salvo se optar pelo regime regular. Aluguel de área comum e outras receitas pedem análise.' },
    domestico: { t: 'Fora do campo da CBS e do IBS', red: null, base: 'LC 214/2025, art. 6º',
      d: 'O trabalho com vínculo de emprego não sofre CBS nem IBS. As obrigações são as do eSocial Doméstico.' },
    cooperCred: { t: 'Regime financeiro com regras de cooperativa', red: null, base: 'LC 214/2025, arts. 181 a 233, 271 e 272',
      d: 'As operações entre cooperativa e associado podem ter alíquota zero, por opção. As demais seguem o regime de serviços financeiros.' }
  };
  const tratMap = {
    '01': 'agro', '0119': 'agro', '0121': 'horti', '0122': 'flor', '4789002': 'flor', '0132': 'agro', '0133': 'horti', '0131': 'horti', '0141': 'insumoAgro', '0142': 'insumoAgro', '0155505': 'horti', '0159802': 'padrao',
    '016': 'agroServ', '0163': 'agroServ', '017': 'padrao', '02': 'agro', '0230': 'agroServ', '03': 'agro', '0311604': 'agroServ', '0312404': 'agroServ', '0321305': 'agroServ', '0322107': 'agroServ', '0321304': 'padrao', '0322104': 'padrao',
    '05': 'padrao', '06': 'comb', '07': 'padrao', '08': 'padrao', '09': 'padrao', '10': 'alimento', '1031': 'alimento', '1066': 'insumoAgro', '1091': 'padaria', '1053': 'padrao', '1093': 'padrao', '1096': 'padrao', '1099': 'padrao', '1099605': 'alimento', '1099607': 'alimento', '4637106': 'padrao', '4637107': 'padrao',
    '11': 'padrao', '12': 'padrao', '1742': 'higiene', '1742702': 'menstrual', '18': 'padrao', '1811': 'padrao', '1921': 'comb', '1922501': 'comb', '1931': 'comb', '1932': 'comb',
    '2012': 'insumoAgro', '2013': 'insumoAgro', '2051': 'insumoAgro', '2052': 'higiene', '2061': 'higiene', '2062': 'higiene', '2063': 'higiene', '211': 'farma', '2121': 'farma', '2123': 'farma', '2122': 'insumoAgro',
    '2660': 'medico', '32507': 'medico', '3250706': 'saudeCond', '3250707': 'padrao', '3250709': 'padrao', '35': 'essencial', '3513': 'padrao', '3520401': 'comb', '3530': 'padrao', '36': 'essencial', '3600602': 'padrao', '37': 'essencial', '3702': 'padrao',
    '38': 'padrao', '3831': 'recicla', '3832': 'recicla', '3839': 'recicla', '4110': 'imovVenda', '412': 'obra', '42': 'obra', '43': 'obra', '4221903': 'padrao', '4221905': 'padrao', '4329103': 'padrao', '4399104': 'padrao',
    '45': 'padrao', '4511102': 'usados', '4511104': 'padrao', '4530704': 'usados', '4541204': 'usados', '4541207': 'usados', '46': 'padrao',
    '4621': 'agro', '4622': 'agro', '4623': 'agro', '4623104': 'agro', '4623106': 'insumoAgro', '4623109': 'insumoAgro', '463': 'alimento', '4633801': 'horti', '4633802': 'horti', '4635': 'padrao', '4636': 'padrao', '4644301': 'farma', '4644302': 'insumoAgro', '4645': 'medico',
    '4646': 'higiene', '4647802': 'livro', '4649408': 'higiene', '4649409': 'higiene', '4664': 'medico', '4681': 'combRev', '4681805': 'padrao', '4682': 'combRev', '4683': 'insumoAgro', '4687': 'recicla', '4691': 'mercado', '4692': 'insumoAgro', '4693': 'mercado',
    '47': 'padrao', '4711': 'mercado', '4712': 'mercado', '4721102': 'padaria', '4721': 'alimento', '4721104': 'padrao', '4722': 'alimento', '4723': 'padrao', '4724': 'horti', '4729601': 'padrao', '4729': 'mercado', '4731': 'combRev', '4732': 'padrao',
    '4761001': 'livro', '4761002': 'livro', '4771': 'farma', '4771704': 'insumoAgro', '4772': 'higiene', '4773': 'medico', '4784': 'combRev', '4785': 'usados', '4789004': 'padrao', '4789005': 'higiene',
    '49': 'carga', '4912401': 'transp40', '4912402': 'transpZero', '4912403': 'transpIsento', '4921': 'transpIsento', '4922101': 'transp40', '4922102': 'transp40', '4922103': 'padrao', '4923': 'padrao', '4924': 'padrao', '49299': 'padrao', '4950': 'padrao', '4940': 'padrao',
    '50': 'carga', '5011402': 'transp40', '5012202': 'padrao', '5022001': 'transpZero', '5022002': 'transp40', '5030': 'padrao', '5091201': 'transpZero', '5091202': 'transp40', '5099': 'padrao', '51': 'aereo', '5112901': 'padrao', '5130': 'padrao', '52': 'padrao', '53': 'padrao',
    '55': 'hotel', '56': 'bar', '5620101': 'bar', '58': 'livro', '5819': 'padrao', '5829': 'padrao', '59': 'cultura', '5911102': 'padrao', '60': 'cultura', '61': 'essencial', '62': 'padrao', '63': 'padrao', '6391': 'cultura',
    '64': 'fin', '6424702': 'cooperCred', '6424703': 'cooperCred', '6424704': 'cooperCred', '6462': 'padrao', '6463': 'padrao', '65': 'fin', '6511102': 'padrao', '6520': 'plano', '6550': 'plano', '66': 'finAux', '6621': 'padrao', '6622': 'finAux',
    '6810201': 'imovVenda', '6810202': 'imovLoc', '6810203': 'imovVenda', '682': 'imovServ', '6911701': 'prof30', '6911702': 'padrao', '6911703': 'padrao', '6912': 'padrao', '6920': 'prof30', '70': 'prof30', '7111': 'prof30', '7112': 'prof30', '7119': 'prof30', '712': 'padrao',
    '72': 'padrao', '73': 'comunic', '7319001': 'padrao', '7320': 'padrao', '74': 'padrao', '7420004': 'padrao', '7490103': 'prof30', '7490105': 'padrao', '75': 'prof30', '77': 'padrao', '78': 'padrao', '79': 'turismo', '7990': 'turismo', '80': 'padrao', '81': 'padrao', '8112': 'condominio',
    '82': 'padrao', '8230001': 'cultura', '8299706': 'finAux', '84': 'publico', '851': 'edu60', '852': 'edu60', '853': 'edu60', '854': 'edu60', '855': 'padrao', '8550301': 'entidade', '859': 'eduLivre', '8591': 'desporto',
    '86': 'saude60', '8660': 'padrao', '8690901': 'saudeCond', '8690903': 'saudeCond', '8690904': 'saudeCond', '8690999': 'saudeCond', '8650099': 'saudeCond', '87': 'saudeCond', '88': 'entidade',
    '90': 'cultura', '9002702': 'padrao', '91': 'cultura', '92': 'bets', '9311': 'desporto', '9312': 'entidade', '9313': 'desporto', '9319': 'desporto', '9321': 'hotel', '9329': 'padrao', '94': 'entidade', '95': 'padrao', '96': 'padrao', '9603': 'saudeCond', '97': 'domestico', '99': 'entidade'
  };
  const notaCnae = {
    '4721104': 'Doces, balas e chocolates em geral ficam fora da cesta básica e pagam a alíquota padrão.',
    '4722901': 'As carnes listadas na Cesta Básica Nacional (Anexo I) têm alíquota zero. Embutidos, carvão, bebidas e temperos seguem outras regras.',
    '4722902': 'Peixes listados na cesta básica têm alíquota zero. A lei exclui alguns itens, como salmão, atum e bacalhau: confira o NCM.',
    '8650002': 'O nutricionista fica no grupo da saúde (Anexo III, 60%), e não na lista de 30% das profissões regulamentadas.',
    '7020400': 'A redução de 30% alcança administradores e economistas registrados em conselho. Consultoria sem profissão regulamentada paga a alíquota padrão.',
    '6920602': 'Vale quando o serviço é de contabilista registrado no CRC.',
    '5611204': 'Bebida alcoólica paga a alíquota padrão. A redução de 40% vale para a comida e a bebida sem álcool.',
    '5611205': 'Bebida alcoólica, ingresso e couvert artístico ficam fora da redução de 40%.',
    '8640202': 'Laboratório presta serviço de saúde do Anexo III. Separe a receita de convênio e controle as glosas.',
    '9603': 'Serviços funerários e de cremação constam do Anexo III. Venda de jazigo e de produtos pede análise separada.',
    '4731800': 'O PIS/Cofins monofásico dos combustíveis vale até 28/02/2027.',
    '7119': 'Vale para engenheiros, agrônomos, técnicos industriais e outras profissões da lista do art. 127.'
  };

  /* ---------- 2. Imposto Seletivo ---------- */
  const IS = {
    beb: ['Paga Imposto Seletivo', 'Fabricante e importador recolhem a partir de 1º/03/2027. Alíquotas de 2027: cerveja 4,2%; vinho 8%; aguardente de cana 20%; demais destilados 24%. Pequeno produtor pode ter redução.'],
    ref: ['Paga Imposto Seletivo se a bebida for açucarada', 'Bebida açucarada do NCM 2202.10.00 paga 2,6% na saída da fábrica ou na importação, a partir de 1º/03/2027.'],
    fumo: ['Paga Imposto Seletivo', 'Cigarros: 66,7% mais R$ 3,50 por maço de 20 unidades, no fabricante ou importador, a partir de 1º/03/2027. Demais produtos do fumo têm tabela própria.'],
    vei: ['Paga Imposto Seletivo', 'A alíquota-base vai de 3,9% (carga) a 6,3% (automóveis), com ajustes por potência, combustível e eficiência. Quem recolhe é o fabricante ou importador, a partir de 1º/03/2027.'],
    nav: ['Paga Imposto Seletivo, salvo exceções', 'Aeronaves e embarcações estão na lista. Há casos de alíquota zero em 2027: confira o NCM e o uso.'],
    min: ['Alíquota zero em 2027', 'Os bens minerais da lista (como minério de ferro, petróleo, gás natural e carvão) estão no Imposto Seletivo, com alíquota zero em 2027 e teto de 0,25%.'],
    bet: ['Paga Imposto Seletivo', 'Concursos de prognósticos e apostas pagam 0,5% em 2027, a partir de 1º/03/2027.'],
    rev: ['Não recolhe, mas compra com o imposto embutido', 'O Imposto Seletivo é cobrado uma vez, do fabricante ou importador. Ele entra no custo e não gera crédito: refaça o preço de venda.']
  };
  const isMap = { '1111': 'beb', '1112': 'beb', '1113502': 'beb', '1122401': 'ref', '1122403': 'ref', '1122404': 'ref', '1122499': 'ref', '1220401': 'fumo', '1220402': 'fumo', '1220499': 'fumo', '2910701': 'vei', '2920401': 'vei', '3012': 'nav', '3041': 'nav', '05': 'min', '06': 'min', '0710301': 'min', '92': 'bet',
    '4635402': 'rev', '4635403': 'rev', '4635499': 'rev', '4636202': 'rev', '4723': 'rev', '4729601': 'rev', '4511101': 'rev', '4511103': 'rev', '4511104': 'rev', '4711': 'rev', '4712': 'rev', '4729602': 'rev', '5611204': 'rev', '5611205': 'rev', '4763605': 'rev' };

  /* ---------- 3. ICMS, ISS e IPI enquanto dura a transição ---------- */
  // c comércio, i indústria, s serviço, m misto, t transporte, x sem tributo típico
  const locMap = { '01': 'c', '016': 's', '02': 'c', '0230': 's', '03': 'c', '05': 'c', '06': 'c', '07': 'c', '08': 'c', '09': 's', '1': 'i', '18': 'm', '2': 'i', '30': 'i', '31': 'i', '32': 'i', '3250706': 's', '3250709': 's', '2539': 'm', '2599302': 'm', '33': 's', '35': 'c', '3511502': 's', '3530': 'c', '36': 's', '37': 's', '38': 's', '3831': 'c', '3832': 'c', '3839': 'c', '39': 's',
    '41': 's', '4110': 'x', '42': 's', '43': 's', '45': 'c', '4512': 's', '4520': 'm', '4530706': 's', '4542101': 's', '4542102': 's', '4543': 'm', '46': 'c', '461': 's', '47': 'c', '49': 't', '4912402': 's', '4912403': 's', '4921301': 's', '4923': 's', '4924': 's', '4929901': 's', '4929903': 's', '4930201': 's', '50': 't', '51': 't', '52': 's', '53': 's', '5320': 'm', '55': 's', '56': 'c', '58': 'm', '59': 's', '60': 's', '61': 'c', '62': 's', '63': 's', '64': 's', '6462': 'x', '6463': 'x', '647': 'x', '65': 'x', '6550': 's', '66': 's',
    '6810': 'x', '682': 's', '69': 's', '7': 's', '77': 'x', '8': 's', '8112': 'x', '84': 'x', '9': 's', '94': 'x', '97': 'x', '99': 'x' };

  /* ---------- 4. Simples Nacional: anexo provável ---------- */
  const ANX = {
    I: ['Anexo I', 'Comércio. Alíquota inicial de 4%.'],
    II: ['Anexo II', 'Indústria. Alíquota inicial de 4,5%.'],
    III: ['Anexo III', 'Serviços. Alíquota inicial de 6%.'],
    IV: ['Anexo IV', 'Serviços com INSS patronal fora do DAS. Alíquota inicial de 4,5%, mais a contribuição patronal de 20% sobre a folha paga em DARF.'],
    R: ['Anexo III ou V, pelo Fator R', 'Folha de 28% ou mais da receita: Anexo III, a partir de 6%. Abaixo disso: Anexo V, a partir de 15,5%.'],
    'III/IV': ['Anexo III ou IV', 'Instalação, reparo e manutenção ficam no Anexo III. Quando o serviço faz parte de uma obra contratada, vai para o Anexo IV, com INSS patronal fora do DAS.'],
    'I/III': ['Anexo I e III', 'Separe as receitas: venda de peças e mercadorias no Anexo I; mão de obra no Anexo III.'],
    'II/III': ['Anexo II ou III', 'Produção para venda fica no Anexo II. Serviço por encomenda do cliente final, sujeito a ISS, fica no Anexo III.'],
    'T': ['Anexo III, sem a parcela do ISS e com a do ICMS', 'Transporte intermunicipal e interestadual de carga usa o Anexo III, trocando a parcela do ISS pela do ICMS do Anexo I.'],
    V: ['Não pode optar pelo Simples', 'A LC 123/2006, art. 17, veda esta atividade.'],
    C: ['Anexo a confirmar', 'O enquadramento depende do tipo de receita. Confira a LC 123/2006, art. 18, e a Resolução CGSN 140/2018, art. 25.'],
    N: ['Não se aplica', 'A natureza jurídica ou a atividade não é própria do Simples Nacional.']
  };
  const anxMap = { '01': 'I', '016': 'III', '02': 'I', '0230': 'III', '03': 'I', '05': 'II', '06': 'II', '07': 'II', '08': 'II', '09': 'III', '1': 'II', '1220401': 'V', '1220402': 'V', '18': 'II/III', '2': 'II', '2092401': 'V', '2550': 'V', '2539': 'II/III', '2599302': 'II/III', '30': 'II', '31': 'II', '32': 'II', '3250706': 'R', '3250709': 'III', '33': 'III', '35': 'V', '3520': 'C', '3530': 'C', '36': 'C', '37': 'III', '38': 'III', '3831': 'II', '3832': 'II', '3839': 'II', '39': 'III',
    '4110': 'V', '412': 'IV', '42': 'IV', '43': 'IV', '4321': 'III/IV', '4322': 'III/IV', '4329': 'III/IV', '4329103': 'III', '4399104': 'C', '4399101': 'IV', '45': 'I', '4512901': 'R', '4512902': 'I/III', '4520': 'I/III', '4530706': 'R', '4542101': 'R', '4542102': 'I/III', '4543': 'I/III', '46': 'I', '461': 'R', '4636202': 'V', '4681': 'I', '47': 'I', '4751202': 'I/III', '4771702': 'I/III',
    '4911': 'T', '4912': 'C', '4912403': 'C', '4921': 'III', '4922': 'V', '4923': 'III', '4924': 'III', '4929': 'III', '4929902': 'C', '4929904': 'C', '4930201': 'III', '4930': 'T', '4940': 'T', '4950': 'III', '50': 'T', '5011402': 'C', '5012202': 'C', '5022': 'C', '5030': 'III', '5091': 'C', '5099': 'III', '51': 'C', '5120': 'T', '52': 'III', '5221': 'C', '5250801': 'R', '5250802': 'R', '53': 'III', '5310501': 'N', '55': 'III', '56': 'I',
    '58': 'C', '59': 'III', '5911102': 'R', '60': 'C', '61': 'C', '62': 'R', '6209': 'R', '6311': 'R', '6319': 'R', '6391': 'R', '6399': 'R', '64': 'V', '6462': 'V', '6463': 'V', '6493': 'C', '65': 'V', '6511102': 'C', '6550': 'C', '66': 'V', '6619302': 'C', '6619399': 'C', '6621': 'R', '6622': 'III', '6629': 'C', '6630': 'C',
    '6810201': 'C', '6810202': 'V', '6810203': 'V', '6821': 'III', '6822': 'R', '6911701': 'IV', '6911702': 'R', '6911703': 'R', '6912': 'N', '6920601': 'III', '6920602': 'R', '70': 'R', '71': 'R', '72': 'R', '73': 'R', '74': 'R', '7420': 'III', '75': 'R', '77': 'III', '7740': 'C', '7810': 'R', '782': 'V', '783': 'V', '79': 'III', '80': 'III', '8011101': 'IV', '8012': 'C', '8030': 'R', '8111': 'C', '8112': 'N', '8121': 'IV', '8122': 'III', '8129': 'IV', '8130': 'IV',
    '82': 'III', '8292': 'II/III', '8299704': 'R', '84': 'N', '85': 'III', '853': 'R', '8550301': 'N', '8591': 'R', '8592901': 'R', '86': 'R', '8622': 'III', '8690901': 'R', '87': 'C', '88': 'C', '90': 'III', '9002701': 'R', '91': 'III', '92': 'V', '93': 'III', '9312': 'N', '9313': 'R', '94': 'N', '95': 'III', '96': 'III', '97': 'N', '99': 'N' };

  /* ---------- 5. Lucro presumido: percentuais de presunção (IRPJ, CSLL) ---------- */
  const preMap = { '0': [8, 12], '016': [32, 32], '09': [32, 32], '0230': [32, 32], '1': [8, 12], '2': [8, 12], '30': [8, 12], '31': [8, 12], '32': [8, 12], '3250706': [32, 32], '33': [32, 32], '35': [8, 12], '3511502': [32, 32], '36': [8, 12], '37': [32, 32], '38': [32, 32], '3831': [8, 12], '3832': [8, 12], '3839': [8, 12], '39': [32, 32], '4110': [8, 12], '412': [8, 12, 'Obra com fornecimento de todos os materiais. Só mão de obra: 32%.'], '42': [8, 12, 'Obra com fornecimento de todos os materiais. Só mão de obra: 32%.'], '43': [32, 32, 'Com fornecimento de todos os materiais da obra, 8% e 12%.'],
    '45': [8, 12], '4512': [32, 32], '4520': [32, 32, 'Venda de peças: 8% e 12%.'], '4543': [32, 32, 'Venda de peças: 8% e 12%.'], '4530706': [32, 32], '4542': [32, 32], '46': [8, 12], '461': [32, 32], '4681': [1.6, 12, 'Percentual de 1,6% na revenda de combustíveis para consumo.'], '47': [8, 12], '4731': [1.6, 12, 'Loja de conveniência e demais mercadorias: 8% e 12%.'], '4784': [1.6, 12], '49': [16, 12], '4911': [8, 12], '4930': [8, 12], '4940': [8, 12], '50': [8, 12], '5011402': [16, 12], '5012202': [16, 12], '5022': [16, 12], '5091': [16, 12], '5099': [16, 12], '5030': [32, 32], '51': [16, 12], '5120': [8, 12], '52': [32, 32], '53': [32, 32], '55': [32, 32], '56': [8, 12], '58': [8, 12, 'Serviço editorial para terceiros: 32%.'], '59': [32, 32], '6': [32, 32], '6810201': [8, 12], '6810203': [8, 12], '7': [32, 32], '8': [32, 32], '86': [32, 32], '8610': [8, 12, 'Serviço hospitalar por sociedade empresária que atenda às normas da Anvisa.'], '8630501': [8, 12, 'Só para serviço hospitalar por sociedade empresária que atenda às normas da Anvisa. Consultas: 32%.'], '8630502': [8, 12, 'Só para serviço hospitalar ou de diagnóstico por sociedade empresária que atenda às normas da Anvisa. Consultas: 32%.'], '8640': [8, 12, 'Para diagnóstico e terapia por sociedade empresária que atenda às normas da Anvisa. Caso contrário: 32%.'], '9': [32, 32] };
  const soReal = ['642', '643', '644', '645', '6491', '6492', '651', '6512', '6530', '6542', '6520', '6612'];

  /* ---------- 6. Obrigações próprias do setor ---------- */
  const SET = {
    dimob: ['DIMOB', 'Declaração de informações sobre atividades imobiliárias (venda, intermediação e aluguel).', 'Anual: 26/02/2027'],
    dmed: ['Dmed', 'Declaração de serviços médicos e de saúde: pagamentos recebidos de pessoas físicas, por CPF.', 'Anual: 26/02/2027'],
    receitaSaude: ['Receita Saúde', 'Recibo eletrônico obrigatório para o profissional que atende como pessoa física. A empresa emite NFS-e.', 'A cada atendimento'],
    dere: ['DeRE', 'Declaração de Regimes Específicos da CBS e do IBS. Já está em vigor e não foi adiada.', 'Mensal: dia 15'],
    efin: ['e-Financeira', 'Informa saldos e movimentações financeiras à Receita Federal, para as entidades obrigadas.', 'Semestral: fevereiro e agosto'],
    cte: ['CT-e e MDF-e', 'Conhecimento de transporte e manifesto de carga, com os campos de CBS e IBS. No transporte rodoviário, informe também o CIOT quando houver frete de terceiro.', 'A cada viagem'],
    bpe: ['BP-e', 'Bilhete de passagem eletrônico com os campos de CBS e IBS.', 'A cada passagem'],
    cno: ['CNO e SERO', 'Cadastro da obra em até 30 dias do início e aferição do INSS para emitir a certidão da obra.', 'Por obra'],
    ret11: ['Retenção de 11% de INSS', 'Na cessão de mão de obra ou empreitada, destaque a retenção na nota. Prestador e tomador informam na EFD-Reinf (R-2010 e R-2020).', 'A cada nota; EFD-Reinf no dia 15'],
    ret: ['RET da incorporação', 'Empreendimento com patrimônio de afetação pode ter regra própria de transição para a CBS. Revise cada incorporação.', 'Por empreendimento'],
    cib: ['CIB e valor de referência', 'O imóvel passa a ter cadastro nacional único. Confira a inscrição de cada unidade antes de emitir a nota.', 'Ao longo de 2027'],
    nfimov: ['NFS-e de aluguel', 'Locação, cessão e arrendamento passam a exigir NFS-e com CBS e IBS (Ato Conjunto RFB/CGIBS 27/2026).', 'A partir de 01/03/2027'],
    funrural: ['Funrural e DITR', 'Contribuição sobre a comercialização ou sobre a folha, conforme a opção, informada no eSocial ou na EFD-Reinf. DITR para o imóvel rural.', 'Mensal: dia 20; DITR em setembro'],
    lcdpr: ['LCDPR', 'Livro Caixa Digital do produtor rural pessoa física com receita acima de R$ 4,8 milhões.', 'Anual: com o IRPF'],
    nfp: ['NF-e de produtor rural', 'Emissão eletrônica nas vendas do produtor, com CBS e IBS quando for contribuinte.', 'A cada venda'],
    scanc: ['SCANC e LMC', 'Informações do ICMS sobre combustíveis e Livro de Movimentação de Combustíveis, conforme a posição na cadeia.', 'Mensal e diário'],
    nf3e: ['NF3e', 'Nota fiscal de energia elétrica com os campos de CBS e IBS.', 'Mensal'],
    nfcom: ['NFCom', 'Nota fiscal de comunicação e telecomunicação com os campos de CBS e IBS.', 'Mensal'],
    nfag: ['NFAg', 'Nota fiscal de água e saneamento, com CBS e IBS.', 'A partir de 01/01/2027'],
    nfgas: ['NFGas', 'Nota fiscal de gás canalizado, com CBS e IBS.', 'A partir de 01/01/2027'],
    blocok: ['Bloco K da EFD ICMS/IPI', 'Controle de produção e estoque, completo ou simplificado conforme o porte e a atividade.', 'Mensal'],
    ipi: ['IPI', 'Continua cobrado até 28/02/2027. Em 1º/03 vai a zero para quase todos os produtos; a exceção é o que tem industrialização incentivada na Zona Franca de Manaus.', 'Até 28/02/2027'],
    doi: ['DOI', 'Declaração sobre Operações Imobiliárias registradas no cartório.', 'Mensal'],
    coaf: ['Comunicação ao Coaf', 'Cadastro, controles internos e comunicação de operações suspeitas ou em espécie nos limites da norma do setor.', 'Conforme a operação; declaração anual'],
    dctfcond: ['Declarações do condomínio', 'eSocial, EFD-Reinf e DCTFWeb da folha e das retenções feitas de prestadores.', 'Mensal'],
    ecdent: ['ECD e ECF de entidade imune ou isenta', 'A ECF é exigida das entidades imunes e isentas. A ECD depende da receita e das regras da Receita Federal.', '30/06/2027 e 30/07/2027'],
    glosa: ['Controle de glosas', 'Registre as glosas de convênio por nota: o valor não pago sai da base da CBS e do IBS.', 'Mensal'],
    ntmono: ['Produtos monofásicos e com ST', 'Até 28/02, siga separando os produtos com PIS/Cofins monofásico. O ICMS-ST continua durante a transição.', 'A cada venda'],
    issFixo: ['ISS fixo de sociedade profissional', 'Sociedade uniprofissional pode recolher ISS por profissional. Confira a regra e o cadastro no município.', 'Conforme o município']
  };
  const setMap = [
    ['^(4110|6810|682)', ['dimob', 'cib']], ['^(6810202|682)', ['nfimov']], ['^4110', ['ret', 'cno']], ['^(412|42|43)', ['cno', 'ret11']], ['^(86|3250706)', ['dmed', 'glosa', 'receitaSaude']], ['^(6550|6520)', ['dmed', 'dere']],
    ['^(64(?!6[23])|65(?!50|20)|92)', ['dere']], ['^(64[23]|6493|65[134]|661)', ['efin']], ['^(4911|4930|4940|5011401|5012201|5021|5120)', ['cte']], ['^(4912401|492|5011402|5022|5091|511)', ['bpe']], ['^(8011|812|813|80200|7820|7830|8111)', ['ret11']],
    ['^0[123](?!6)', ['nfp', 'funrural', 'lcdpr']], ['^(4731|4681|1921|1922|1931|1932)', ['scanc']], ['^351', ['nf3e']], ['^61', ['nfcom']], ['^(36|37)', ['nfag']], ['^3520', ['nfgas']], ['^(1|2|30|31|32(?!5070[69]))', ['ipi', 'blocok']], ['^6912', ['doi', 'coaf']],
    ['^(4110|6821|6491|4783101|4511|6920|7490104|9200)', ['coaf']], ['^8112', ['dctfcond']], ['^(94|88|9312)', ['ecdent']], ['^(4711|4712|4771|4530|4541|4635|4723|4646|4772|4729|4741)', ['ntmono']], ['^(6911701|6920601|7111|7112|75|8630|8650|6911703)', ['issFixo']]
  ];

  /* ---------- 7. Obrigações por regime ---------- */
  // tipo: mensal | anual | reforma ; se: condição
  const nome = { mei: 'MEI', sn: 'Simples Nacional (CBS e IBS no DAS)', hib: 'Simples Nacional híbrido (CBS e IBS por fora)', lp: 'Lucro Presumido', lr: 'Lucro Real' };
  function obrigacoes(reg, f) {
    const o = [], add = (tipo, n, d, p) => o.push({ tipo, n, d, p });
    const simples = reg === 'sn' || reg === 'hib', normal = reg === 'lp' || reg === 'lr';
    if (reg === 'mei') {
      add('mensal', 'DAS-MEI', 'Guia única com INSS, ICMS e/ou ISS. Em 2027 passa a ter também parcela fixa de CBS e IBS.', 'Dia 20');
      add('mensal', 'Relatório mensal de receitas', 'Controle simples do que foi vendido, com as notas de compra e venda anexadas.', 'Dia 20');
      add('mensal', 'Nota fiscal', 'Obrigatória para cliente com CNPJ. A partir de 2027, a Resolução CGSN 190/2026 amplia a exigência para todas as vendas, inclusive a pessoa física. Serviço: Emissor Nacional da NFS-e.', 'A cada venda');
      add('anual', 'DASN-SIMEI', 'Declaração anual do faturamento de 2026.', '31/05/2027');
      if (f.func) add('mensal', 'eSocial simplificado e DAE', 'Folha dos empregados, com INSS e FGTS em guia única. Limite de até 2 empregados a partir de 2027.', 'Dia 20');
    }
    if (simples) {
      add('mensal', 'PGDAS-D e DAS', reg === 'sn' ? 'Declaração mensal e guia única. A receita conta pela emissão da nota: o regime de caixa acabou em 31/12/2026.' : 'Declaração mensal e guia sem as parcelas de CBS e IBS, que são pagas à parte.', 'Dia 20');
      add('anual', 'DEFIS', 'Informações socioeconômicas e fiscais de 2026.', '31/03/2027');
      if (f.icms && !f.pe) add('mensal', 'DeSTDA e obrigações estaduais', 'Substituição tributária, antecipação e diferencial de alíquota do ICMS, quando o estado exigir.', 'Conforme o estado');
      if (f.anexoIV) add('mensal', 'INSS patronal em DARF', 'No Anexo IV, a contribuição patronal de 20% e o RAT ficam fora do DAS e são declarados na DCTFWeb.', 'Dia 20');
      add('anual', 'Escrituração contábil ou livro-caixa', 'Mantenha a contabilidade para distribuir lucro acima da presunção e comprovar o Fator R.', 'Contínuo');
    }
    if (normal) {
      add('mensal', 'PIS e Cofins', reg === 'lp' ? 'Regime cumulativo: 0,65% e 3%, até os fatos de fevereiro de 2027.' : 'Regime não cumulativo: 1,65% e 7,6% com créditos, até os fatos de fevereiro de 2027. Algumas receitas seguem o cumulativo.', '25/01, 25/02 e 25/03/2027 (última)');
      add('mensal', 'EFD-Contribuições', reg === 'lr' ? 'Escrituração do PIS e da Cofins. Registre todos os créditos: o saldo será usado contra a CBS.' : 'Escrituração do PIS e da Cofins do regime cumulativo.', 'Última regular: 14/04/2027');
      add('mensal', 'DCTFWeb com MIT', 'Confissão dos débitos federais, inclusive IRPJ, CSLL, PIS, Cofins, IPI e contribuições da folha.', 'Último dia útil');
      if (reg === 'lp') add('mensal', 'IRPJ e CSLL trimestrais', 'IRPJ de 15% mais adicional de 10% e CSLL de 9% sobre o lucro presumido. Receita anual acima de R$ 5 milhões tem 10% a mais no percentual de presunção sobre o excedente (LC 224/2025).', '29/01, 30/04, 30/07 e 29/10/2027');
      else add('mensal', 'IRPJ e CSLL', 'Estimativa mensal ou apuração trimestral, conforme a opção feita no início do ano. O ajuste anual de 2026 vence em 31/03/2027.', 'Último dia útil');
      add('anual', 'ECD', reg === 'lr' ? 'Escrituração contábil digital de 2026.' : 'Obrigatória para parte do Presumido, como quem distribui lucro acima da presunção sem ter optado pelo livro-caixa.', '30/06/2027');
      add('anual', 'ECF', reg === 'lr' ? 'Escrituração contábil fiscal de 2026, com e-Lalur e e-Lacs.' : 'Escrituração contábil fiscal de 2026.', '30/07/2027');
      add('mensal', 'DIRBI', 'Só para quem usa benefício fiscal da lista da Receita Federal, que passou de 173 para 211 itens.', 'Dia 20 do 2º mês seguinte');
      if (f.icms && !f.pe) add('mensal', 'EFD ICMS/IPI e ICMS', 'Escrituração fiscal e apuração do ICMS, que continua até 2032 com redução gradual a partir de 2029.', 'Conforme o estado');
      if (f.iss && !f.mun) add('mensal', 'ISS e declaração municipal', 'O ISS continua até 2032, com redução gradual a partir de 2029.', 'Conforme o município');
    }
    if (reg !== 'mei') {
      if (f.func) {
        add('mensal', 'eSocial', 'Folha, pró-labore, admissões, férias, desligamentos e saúde e segurança do trabalho.', 'Dia 15');
        add('mensal', 'FGTS Digital', 'Guia do FGTS gerada pelo eSocial.', 'Dia 20');
        add('mensal', 'INSS e IRRF da folha', simples ? 'DARF gerado pela DCTFWeb, com a parte descontada dos segurados e o IRRF.' : 'DARF gerado pela DCTFWeb: patronal, RAT, terceiros, segurados e IRRF.', 'Dia 20');
        if (simples) add('mensal', 'DCTFWeb', 'Confissão das contribuições da folha e das retenções.', 'Último dia útil');
      }
      add('mensal', 'EFD-Reinf', 'Serviços tomados e prestados com retenção, lucros distribuídos e outros rendimentos. Só nos meses com fatos a informar.', 'Dia 15');
      add('mensal', 'IRRF sobre lucros e dividendos', 'Retenção de 10% quando a mesma pessoa física recebe da empresa mais de R$ 50 mil no mês (Lei 15.270/2025).', 'Quando houver distribuição');
    }
    const nf = [f.icms && 'NF-e e NFC-e', f.iss && 'NFS-e'].filter(Boolean).join(' e ') || 'documento fiscal';
    if (reg === 'mei') add('reforma', 'CBS e IBS no DAS fixo', 'O MEI não calcula CBS e IBS sobre a venda e não pode optar pelo regime regular. O cliente empresa quase não aproveita crédito: isso pode pesar na negociação.', '2027');
    if (reg === 'mei') add('reforma', 'Novo limite de receita', 'R$ 110 mil em 2027 e R$ 140 mil a partir de 2028 (LC 238/2026), observada a condição orçamentária prevista na lei.', '01/01/2027');
    if (reg === 'sn') {
      add('reforma', `Campos de CBS e IBS na nota (${nf})`, 'Passam a ser obrigatórios para o Simples no regime único (Ato Conjunto RFB/CGIBS 27/2026).', '01/03/2027');
      add('reforma', 'Decidir se paga CBS e IBS por fora', 'Quem vende para empresas pode ganhar competitividade, porque o cliente passa a tomar crédito cheio. A janela de março vale para o segundo semestre de 2027.', '01 a 31/03/2027');
    }
    if (reg === 'hib' || normal) {
      add('reforma', `Destaque de CBS e IBS na nota (${nf})`, 'Em janeiro e fevereiro o destaque é só teste, sem cobrança: CBS 10,4% e IBS 0,1%, com as reduções da atividade.', 'Já em teste');
      add('reforma', 'Início da cobrança da CBS e do IBS', normal ? 'Substitui o PIS e a Cofins. ICMS e ISS continuam.' : 'As parcelas saem do DAS e passam a ser apuradas com débito e crédito. A data do híbrido segue a expectativa geral e ainda aguarda confirmação oficial.', '01/03/2027');
      add('reforma', 'Apuração assistida', 'A Receita Federal e o Comitê Gestor montam a apuração pelas notas. A empresa confere, ajusta e confirma.', 'Março/2027: até 15/04');
      add('reforma', 'Primeiro pagamento da CBS e do IBS', 'Competência março: CBS estimada e IBS em 30/04; saldo definitivo da CBS em 31/05. As datas são do Ato Conjunto 15/2026 e podem ser ajustadas após o adiamento.', '30/04 e 31/05/2027');
    }
    if (reg === 'hib') add('reforma', 'Renovar ou cancelar a opção', 'A opção é semestral. A janela de março vale para julho a dezembro de 2027, com cancelamento até 31/05.', '01 a 31/03/2027');
    if (normal && f.icms) add('reforma', 'Inventário na virada', 'Guarde o inventário de 31/12/2026 e o de 28/02/2027. O estoque pode gerar crédito presumido de CBS, e a data-base ainda depende de definição da Receita Federal.', '31/12/2026 e 28/02/2027');
    return o;
  }

  /* ---------- 8. Plano de ação ---------- */
  function plano(reg, f, ats) {
    const p = [];
    p.push(['Agora', 'Confira os CNAEs do contrato e do cartão CNPJ com o que a empresa realmente vende.']);
    p.push(['Agora', `Revise o cadastro de ${f.icms ? 'produtos (NCM, CST e cClassTrib)' : ''}${f.icms && f.iss ? ' e de ' : ''}${f.iss || !f.icms ? 'serviços (código da LC 116, NBS e cClassTrib)' : ''}.`]);
    if (reg !== 'mei') p.push(['Janeiro', 'Teste a emissão com CBS e IBS no sistema e confira o arquivo XML, não só o PDF da nota.']);
    if (reg === 'lp' || reg === 'lr') { p.push(['Janeiro', f.icms ? 'Feche o inventário de 31/12/2026 e concilie o PIS e a Cofins do ano.' : 'Concilie o PIS e a Cofins do ano, inclusive retenções sofridas.']); p.push(['Fevereiro', 'Simule preço e margem com a CBS por fora e os créditos das compras.']); p.push(['28 de fevereiro', f.icms ? 'Faça novo inventário e encerre PIS e Cofins (e IPI, se houver).' : 'Encerre a apuração de PIS e Cofins.']); }
    if (reg === 'sn') p.push([f.b2b ? 'Março' : 'Até março', f.b2b ? 'Como a empresa vende para outras empresas, simule o regime híbrido antes de 31/03: o crédito do cliente pode decidir a venda.' : 'Compare o DAS com o regime híbrido. Vendendo só ao consumidor final, ficar no DAS costuma ser mais simples.']);
    if (reg === 'hib') p.push(['Fevereiro', 'Organize as notas de entrada: o crédito das compras depende de documento correto e de imposto pago pelo fornecedor.']);
    if (reg === 'mei') p.push(['Janeiro', 'Ative o Emissor Nacional e acompanhe a receita mês a mês para não passar do limite.']);
    p.push(['Fevereiro', 'Revise contratos de longo prazo e inclua cláusula sobre mudança de tributos.']);
    ats.forEach(a => { const c = a.trat.c; if (c && !p.some(x => x[1] === c)) p.push(['Desta atividade', c]); });
    if (reg !== 'mei') p.push(['1º de março', 'Vire a chave: nota com CBS e IBS conferida, preço atualizado e caixa preparado para o primeiro vencimento.']);
    return p;
  }

  /* ---------- 9. Pernambuco, Paulista e Recife ---------- */
  const MUN = { paulista: 'Paulista (PE)', recife: 'Recife (PE)', pe: 'Outro município de PE', fora: 'Fora de Pernambuco' };
  // Indústrias com ICMS no dia 15 (Agenda Tributária da Sefaz-PE; art. 24, I, "a", do Decreto 44.650/2017). As demais: dia 20.
  const IND15 = ['1220403', '1220499', '1531902', '1822999', '1830001', '1830002', '1830003', '2399101', '2539001', '2710403', '2722802', '2811900', '2831300', '2920401', '2950600', '3092000'];
  function locais(reg, f, ats, mun) {
    const o = [], add = (n, d, p) => o.push({ n, d, p }), simples = reg === 'sn' || reg === 'hib', normal = reg === 'lp' || reg === 'lr', tem = r => ats.some(a => r.test(a.cod));
    if (mun === 'fora' || !ats.length) return o;
    if (f.icms && reg !== 'mei') {
      if (normal) {
        const p = ats[0], ind = p.loc === 'i' && !IND15.includes(p.cod);
        add('Sefaz-PE: ICMS normal', `Alíquota geral de 20,5% nas operações internas; vários produtos têm alíquota ou benefício próprio. DAE com código 005-1.${ind ? ' O dia 20 vale para a indústria com este CNAE principal.' : ''}`, ind ? 'Dia 20' : 'Dia 15');
        add('Sefaz-PE: EFD ICMS/IPI', 'Um arquivo por estabelecimento, mesmo sem movimento. Substitui o SEF, o eDoc e o Sintegra (Portaria SF 126/2018).', 'Dia 15');
        add('Sefaz-PE: inventário no Bloco H', 'O estoque de 31/12/2026 vai na EFD de fevereiro.', '15/03/2027');
        add('Sefaz-PE: diferencial de alíquota', 'Compra de outro estado para uso, consumo ou ativo, quando não sujeita à antecipação. Código 057-4.', 'Dia 15');
      } else add('Sefaz-PE: DeSTDA', 'Informa ICMS-ST, antecipação e diferencial de alíquota do optante do Simples. Exige contador vinculado na Sefaz-PE. O ICMS próprio vai no DAS.', 'Dia 28');
      add('Sefaz-PE: extrato de fronteira', 'ICMS antecipado sobre compras de outros estados, código 058-2. A contestação eletrônica com suspensão abre no dia 10 do mês seguinte e vai até o vencimento. Se a data cair em dia não útil, pague antes.', 'Dia 28 (dia 26 em fevereiro)');
      if (tem(/^(4711|4712)/)) add('Sefaz-PE: antecipação nas compras internas', 'Regra própria de supermercado, minimercado, mercearia e armazém. Código 100-6. Confira se a empresa está enquadrada.', 'Dia 20');
      if (tem(/^(1921|1922|1931|1932|4681)/)) add('Sefaz-PE: ICMS monofásico dos combustíveis', 'Para quem é responsável pelo recolhimento na cadeia. Código 064-7.', 'Dia 10');
      if (tem(/^(1|2|3[012]|45|46)/)) add('Sefaz-PE: ICMS-ST como substituto', 'Só para quem retém ICMS-ST nas vendas internas. Código 011-6. O prazo do Simples é diferente.', simples ? 'Conforme a Agenda da Sefaz-PE' : 'Dia 9');
    }
    if (mun === 'recife') {
      if (f.iss) add('Recife: NFS-e', 'Emissão só pelo Emissor Nacional. O sistema da Prefeitura continua valendo para guias, consultas e declarações.', 'A cada serviço');
      if (f.iss && normal) add('Recife: ISS próprio', 'Alíquota geral de 5%, com percentuais menores para alguns serviços, a partir de 2% (Lei 15.563/1991, art. 116).', 'Dia 10');
      if (f.iss && reg === 'sn' || f.iss && reg === 'hib') add('Recife: ISS no DAS', 'O ISS próprio é pago no DAS, salvo quando o tomador retém.', 'Dia 20');
      if (reg !== 'mei') add('Recife: ISS retido e serviços recebidos', 'Quem contrata serviço declara no sistema da Prefeitura (DSR-e) e recolhe o ISS retido, mesmo sem ter pago o prestador.', 'ISS retido: dia 10');
      add('Recife: taxas de licença', 'Taxas do primeiro e do segundo semestre, quando devidas pela atividade (Portaria 18/2026 da Secretaria de Finanças).', '10/02 e 10/08/2027');
      if (tem(/^(62|63|8599603)/) && normal) add('Recife: benefício do Porto Digital', 'ISS de 2% para serviços de informática que cumpram as regras do programa. O pedido vem antes do início das atividades (Lei 17.244/2006).', 'Mediante requerimento');
      if (tem(/^86/) && normal) add('Recife: saúde pelo SUS', 'Serviço de saúde prestado por convênio ou contrato com o SUS tem ISS de 2%.', 'Dia 10');
      if (tem(/^(461|4512901|4530706|4542101)/) && normal) add('Recife: representante sindicalizado', 'Representação comercial de contribuinte inscrito como sindicalizado tem prazo próprio.', 'Dia 25');
    }
    if (mun === 'paulista') {
      if (f.iss) add('Paulista: NFS-e', normal ? 'Emissão pelo GissOnline (paulista.giss.com.br).' : reg === 'mei' ? 'O MEI emite pelo Emissor Nacional.' : 'Optante do Simples passou para o Emissor Nacional em 01/11/2026. Antes de emitir pelo GissOnline, confirme com a Prefeitura.', 'A cada serviço');
      if (f.iss && normal) add('Paulista: ISS próprio', 'Alíquota de 5% sobre o valor do serviço (Lei 3.472/1997, art. 17).', 'Dia 10');
      if (f.iss && simples) add('Paulista: ISS no DAS', 'O ISS próprio é pago no DAS, salvo quando o tomador retém.', 'Dia 20');
      if (reg !== 'mei') add('Paulista: Declaração de Serviços Tomados', 'Quem contrata serviços declara as notas recebidas no GissOnline e recolhe o ISS retido, quando houver.', 'Dia 10');
    }
    return o;
  }

  const pega = (m, c) => { for (let n = c.length; n > 0; n--) { const v = m[c.slice(0, n)]; if (v !== undefined) return v; } };
  function atividade(cod) {
    const k = pega(tratMap, cod) || 'padrao', trat = TRAT[k], isk = pega(isMap, cod), loc = pega(locMap, cod) || 's', ax = pega(anxMap, cod) || 'C';
    const ef = trat.red === null ? null : { cbs: CBS * (1 - trat.red / 100), ibs: IBS * (1 - trat.red / 100) };
    const setor = [...new Set(setMap.filter(([r]) => new RegExp(r).test(cod)).flatMap(x => x[1]))].map(x => SET[x]);
    return { cod, k, trat, ef, nota: pega(notaCnae, cod), is: isk ? IS[isk] : null, loc, icms: 'cimt'.includes(loc), iss: 'sm'.includes(loc), anexoK: ax, anexo: ANX[ax], pres: pega(preMap, cod), soReal: soReal.some(x => cod.startsWith(x)), setor };
  }
  const LOC = {
    c: 'ICMS. Continua cheio até 2028 e cai aos poucos de 2029 a 2032.', i: 'ICMS e, até 28/02/2027, IPI. O ICMS cai aos poucos de 2029 a 2032.', s: 'ISS. Continua cheio até 2028 e cai aos poucos de 2029 a 2032.',
    m: 'ICMS nas mercadorias e ISS nos serviços, até a extinção em 2033.', t: 'ICMS no transporte entre municípios e estados; ISS dentro do município.', x: 'Em regra não há ICMS nem ISS sobre a receita principal. Confira receitas acessórias.'
  };
  return { MUN, locais, CBS, IBS, TRAT, nome, atividade, obrigacoes, plano, LOC, tratMap, anxMap, locMap, preMap };
})();
if (typeof module !== 'undefined') module.exports = KIT;
