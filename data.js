// Biblioteca de exercícios. Fotos de exemplo: free-exercise-db (domínio público / Unlicense).
const IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

const GROUPS = {
  peito: 'Peito', costas: 'Costas', ombro: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps',
  quadriceps: 'Quadríceps', posterior: 'Posterior', gluteo: 'Glúteos', panturrilha: 'Panturrilha',
  abdomen: 'Abdômen', trapezio: 'Trapézio', cardio: 'Cardio'
};

// Grupos que combinam no mesmo dia (sinergistas ou que não competem entre si)
const PAIRS = {
  peito: ['triceps', 'ombro'], costas: ['biceps', 'trapezio'], ombro: ['trapezio', 'triceps', 'abdomen'],
  biceps: ['costas'], triceps: ['peito', 'ombro'],
  quadriceps: ['posterior', 'gluteo', 'panturrilha'], posterior: ['gluteo', 'panturrilha', 'quadriceps'],
  gluteo: ['posterior', 'quadriceps'], panturrilha: ['quadriceps', 'posterior'],
  abdomen: ['ombro', 'cardio'], trapezio: ['ombro', 'costas'], cardio: ['abdomen']
};

// id | nome | grupo | auxiliares | equipamento | foto | MET | passo 1; passo 2; passo 3 | cuidado
const RAW = `
supino-reto|Supino reto com barra|peito|triceps,ombro|Barra e banco|Barbell_Bench_Press_-_Medium_Grip|3.5|Deite com os pés firmes no chão e as escápulas juntas;Desça a barra até a linha média do peito em 2 a 3 segundos;Empurre até quase estender os cotovelos|Não abra os cotovelos a 90 graus: mantenha perto de 45 a 60 graus do tronco.
supino-halter|Supino reto com halteres|peito|triceps,ombro|Halteres e banco|Dumbbell_Bench_Press|3.5|Deite com os halteres na altura do peito;Empurre para cima aproximando os halteres;Desça controlando até sentir alongar o peito|Não deixe os punhos dobrarem para trás.
supino-inclinado|Supino inclinado com barra|peito|ombro,triceps|Barra e banco inclinado|Barbell_Incline_Bench_Press_-_Medium_Grip|3.5|Ajuste o banco entre 30 e 45 graus;Desça a barra até a parte alta do peito;Empurre mantendo as escápulas presas no banco|Banco inclinado demais transfere o esforço para o ombro.
supino-inclinado-halter|Supino inclinado com halteres|peito|ombro,triceps|Halteres e banco inclinado|Hammer_Grip_Incline_DB_Bench_Press|3.5|Sente no banco a cerca de 30 graus e apoie os halteres no peito;Empurre para cima sem bater os halteres;Desça devagar até a linha do peito|Use as coxas para ajudar a subir os halteres ao começar.
supino-maquina|Supino na máquina|peito|triceps,ombro|Máquina|Machine_Bench_Press|3.5|Ajuste o assento para as pegadas ficarem na altura do peito;Empurre soltando o ar;Volte devagar sem encostar os pesos|Mantenha as costas apoiadas durante toda a série.
crucifixo|Crucifixo com halteres|peito|ombro|Halteres e banco|Dumbbell_Flyes|3.5|Deite com os braços acima do peito e cotovelos levemente dobrados;Abra os braços em arco até a linha do peito;Feche como em um abraço|Carga moderada: o objetivo é alongar com controle.
peck-deck|Voador (peck deck)|peito|ombro|Máquina|Butterfly|3.5|Ajuste o banco para os braços ficarem na altura do peito;Feche à frente e segure 1 segundo;Abra devagar até sentir alongar|Não deixe os ombros subirem em direção às orelhas.
crossover|Crossover na polia|peito|ombro|Polia|Cable_Crossover|3.5|Dê um passo à frente com o tronco levemente inclinado;Puxe os cabos até as mãos se encontrarem;Volte controlando a abertura|Mantenha o mesmo ângulo de cotovelo do início ao fim.
flexao|Flexão de braço|peito|triceps,abdomen|Peso do corpo|Pushups|3.0|Mãos um pouco além da largura dos ombros e corpo alinhado;Desça até o peito quase tocar o chão;Empurre sem deixar o quadril cair|Se estiver difícil, apoie os joelhos no chão.
mergulho-peito|Paralelas para peito|peito|triceps,ombro|Barras paralelas|Dips_-_Chest_Version|3.5|Segure nas barras e incline o tronco à frente;Desça até os cotovelos chegarem perto de 90 graus;Suba contraindo o peito|Evite descer demais se sentir incômodo no ombro.

puxada-frente|Puxada frontal|costas|biceps|Polia alta|Wide-Grip_Lat_Pulldown|3.5|Segure a barra um pouco além dos ombros e trave as coxas;Puxe até a parte alta do peito levando os cotovelos para baixo;Suba devagar até alongar as costas|Não balance o tronco para ajudar.
puxada-triangulo|Puxada com triângulo|costas|biceps|Polia alta|V-Bar_Pulldown|3.5|Segure o triângulo com as palmas voltadas uma para a outra;Puxe até a parte alta do peito;Volte controlando|Pense em puxar com os cotovelos, não com as mãos.
puxada-supinada|Puxada supinada|costas|biceps|Polia alta|Underhand_Cable_Pulldowns|3.5|Segure com as palmas voltadas para você, na largura dos ombros;Puxe até o peito com os cotovelos junto ao corpo;Suba até estender os braços|Mantenha o peito aberto durante a puxada.
barra-fixa|Barra fixa|costas|biceps|Barra fixa|Pullups|3.5|Segure a barra e deixe o corpo alongado;Suba até o queixo passar da barra;Desça de forma controlada|Se não completar as repetições, use elástico ou graviton.
remada-curvada|Remada curvada com barra|costas|biceps,posterior|Barra|Bent_Over_Barbell_Row|3.5|Incline o tronco com a coluna reta e joelhos semiflexionados;Puxe a barra em direção ao umbigo;Desça sem perder a postura|Se a lombar arredondar, diminua a carga.
remada-baixa|Remada baixa|costas|biceps|Polia baixa|Seated_Cable_Rows|3.5|Sente com a coluna reta e joelhos levemente dobrados;Puxe até o abdômen juntando as escápulas;Volte alongando as costas|O tronco fica quase parado: quem trabalha são os braços e as costas.
remada-unilateral|Remada unilateral (serrote)|costas|biceps|Halter e banco|One-Arm_Dumbbell_Row|3.5|Apoie um joelho e uma mão no banco;Puxe o halter em direção ao quadril;Desça até alongar o braço|Não gire o tronco para subir o peso.
remada-cavalinho|Remada cavalinho|costas|biceps,trapezio|Barra T|T-Bar_Row_with_Handle|3.5|Incline o tronco com a coluna firme;Puxe a carga até o abdômen;Desça devagar|Mantenha o pescoço alinhado com a coluna.
remada-maquina|Remada na máquina|costas|biceps|Máquina|Leverage_Iso_Row|3.5|Ajuste o apoio para o peito ficar encostado;Puxe os cotovelos para trás;Volte sem soltar o peso|Não tire o peito do apoio.
pulldown|Pulldown com braços estendidos|costas|triceps|Polia alta|Straight-Arm_Pulldown|3.5|Fique em pé com os braços quase estendidos à frente;Leve a barra até as coxas;Suba até a altura dos ombros|Os cotovelos não dobram durante o movimento.
extensao-lombar|Extensão lombar|costas|gluteo,posterior|Banco romano|Hyperextensions_Back_Extensions|3.0|Apoie o quadril no banco e cruze os braços;Desça com a coluna alinhada;Suba até o corpo ficar reto|Não passe da linha reta: evite hiperextender a coluna.

desenvolvimento-halter|Desenvolvimento com halteres|ombro|triceps|Halteres e banco|Dumbbell_Shoulder_Press|3.5|Sente com as costas apoiadas e halteres na altura das orelhas;Empurre para cima sem bater os halteres;Desça até a altura das orelhas|Contraia o abdômen para não arquear a lombar.
desenvolvimento-maquina|Desenvolvimento na máquina|ombro|triceps|Máquina|Machine_Shoulder_Military_Press|3.5|Ajuste o banco para as pegadas ficarem na altura dos ombros;Empurre para cima;Volte devagar|Não trave os cotovelos no alto.
desenvolvimento-barra|Desenvolvimento com barra|ombro|triceps|Barra|Barbell_Shoulder_Press|3.5|Segure a barra um pouco além dos ombros;Empurre acima da cabeça;Desça até a altura do queixo|Evite descer a barra atrás da nuca.
elevacao-lateral|Elevação lateral|ombro|trapezio|Halteres|Side_Lateral_Raise|3.5|Em pé, halteres ao lado do corpo;Suba até a altura dos ombros com os cotovelos levemente dobrados;Desça em 2 a 3 segundos|Use pouca carga e não dê impulso.
elevacao-frontal|Elevação frontal|ombro|peito|Halteres|Front_Dumbbell_Raise|3.5|Em pé, halteres à frente das coxas;Suba um braço até a altura do ombro;Desça controlando e alterne|Não incline o tronco para trás.
crucifixo-inverso|Crucifixo inverso na máquina|ombro|trapezio,costas|Máquina|Reverse_Machine_Flyes|3.5|Sente de frente para o encosto;Abra os braços até a linha dos ombros;Volte devagar|Pense em afastar as mãos, sem encolher os ombros.
crucifixo-inverso-halter|Crucifixo inverso com halteres|ombro|trapezio,costas|Halteres e banco|Seated_Bent-Over_Rear_Delt_Raise|3.5|Sente e incline o tronco à frente;Abra os braços até a altura dos ombros;Desça controlando|Carga leve e coluna reta.
face-pull|Face pull|ombro|trapezio,costas|Polia e corda|Face_Pull|3.5|Ajuste a polia na altura do rosto;Puxe a corda em direção ao rosto abrindo os cotovelos;Volte devagar|Ótimo para a saúde do ombro: priorize o controle.
arnold|Desenvolvimento Arnold|ombro|triceps|Halteres e banco|Arnold_Dumbbell_Press|3.5|Comece com as palmas voltadas para você;Gire os punhos enquanto empurra para cima;Desça fazendo o giro contrário|Faça o giro suave, sem pressa.

encolhimento|Encolhimento com halteres|trapezio|ombro|Halteres|Dumbbell_Shrug|3.5|Em pé, halteres ao lado do corpo;Suba os ombros em direção às orelhas;Segure 1 segundo e desça|Não gire os ombros.
encolhimento-barra|Encolhimento com barra|trapezio|ombro|Barra|Barbell_Shrug|3.5|Segure a barra na largura dos ombros;Eleve os ombros o máximo possível;Desça devagar|Braços estendidos: não puxe com o bíceps.
remada-alta|Remada alta|trapezio|ombro,biceps|Polia baixa|Upright_Cable_Row|3.5|Segure a barra à frente das coxas;Puxe até a altura do peito com os cotovelos altos;Desça controlando|Se incomodar o ombro, abra a pegada e suba menos.

rosca-direta|Rosca direta com barra|biceps||Barra|Barbell_Curl|3.5|Em pé, segure a barra com as palmas para cima;Suba dobrando os cotovelos;Desça até quase estender|Cotovelos parados ao lado do corpo.
rosca-w|Rosca com barra W|biceps||Barra W|EZ-Bar_Curl|3.5|Segure nas curvas da barra;Suba até contrair o bíceps;Desça em 2 a 3 segundos|A barra W costuma ser mais confortável para os punhos.
rosca-alternada|Rosca alternada|biceps||Halteres|Dumbbell_Alternate_Bicep_Curl|3.5|Em pé, um halter em cada mão;Suba um braço girando a palma para cima;Desça e alterne|Não balance o corpo.
rosca-martelo|Rosca martelo|biceps||Halteres|Hammer_Curls|3.5|Palmas voltadas uma para a outra;Suba sem girar os punhos;Desça controlando|Trabalha também o antebraço.
rosca-scott|Rosca Scott|biceps||Banco Scott|Preacher_Curl|3.5|Apoie os braços no banco;Suba até a contração;Desça sem soltar o peso|Não estenda o cotovelo com tranco.
rosca-inclinada|Rosca no banco inclinado|biceps||Halteres e banco|Incline_Dumbbell_Curl|3.5|Sente no banco inclinado com os braços soltos;Suba os halteres sem mover os cotovelos;Desça até alongar|Use menos carga do que na rosca em pé.
rosca-polia|Rosca na polia|biceps||Polia baixa|Standing_Biceps_Cable_Curl|3.5|Fique de frente para a polia baixa;Suba a barra até o peito;Desça mantendo a tensão|Fique firme: o tronco não se move.
rosca-concentrada|Rosca concentrada|biceps||Halter|Concentration_Curls|3.5|Sente e apoie o cotovelo na parte interna da coxa;Suba o halter até contrair;Desça devagar|Foque na contração, não na carga.

triceps-corda|Tríceps na corda|triceps||Polia e corda|Triceps_Pushdown_-_Rope_Attachment|3.5|Cotovelos junto ao corpo;Empurre para baixo abrindo a corda no final;Suba até os antebraços passarem da horizontal|Os cotovelos não saem do lugar.
triceps-barra|Tríceps na polia com barra|triceps||Polia alta|Triceps_Pushdown|3.5|Segure a barra com os cotovelos junto ao corpo;Empurre até estender os braços;Volte controlando|Não use o peso do corpo para empurrar.
triceps-testa|Tríceps testa|triceps||Barra W e banco|Lying_Triceps_Press|3.5|Deite com os braços estendidos acima do peito;Desça a barra em direção à testa;Estenda os cotovelos|Peça ajuda com cargas altas.
triceps-frances|Tríceps francês|triceps||Halter|Standing_Dumbbell_Triceps_Extension|3.5|Segure o halter acima da cabeça com as duas mãos;Desça atrás da cabeça;Estenda os braços|Mantenha os cotovelos apontados para cima.
triceps-banco|Tríceps no banco|triceps|peito,ombro|Banco|Bench_Dips|3.0|Apoie as mãos no banco atrás do corpo;Desça até perto de 90 graus nos cotovelos;Suba estendendo os braços|Mantenha as costas próximas do banco.
supino-fechado|Supino fechado|triceps|peito,ombro|Barra e banco|Close-Grip_Barbell_Bench_Press|3.5|Segure a barra na largura dos ombros;Desça com os cotovelos junto ao corpo;Empurre até estender|Pegada estreita demais força os punhos.
triceps-coice|Tríceps coice|triceps||Halter|Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension|3.5|Incline o tronco e deixe o braço paralelo ao chão;Estenda o cotovelo para trás;Volte devagar|O braço fica parado: só o antebraço se move.

agachamento|Agachamento livre|quadriceps|gluteo,posterior|Barra|Barbell_Squat|5.0|Barra apoiada no trapézio e pés na largura dos ombros;Desça levando o quadril para trás e para baixo;Suba empurrando o chão|Joelhos seguem a direção dos pés e a coluna fica neutra.
agachamento-smith|Agachamento no Smith|quadriceps|gluteo|Smith|Smith_Machine_Squat|5.0|Posicione a barra no trapézio e os pés um pouco à frente;Desça até perto de 90 graus;Suba sem travar os joelhos|Ajuste as travas de segurança antes de começar.
agachamento-hack|Agachamento hack|quadriceps|gluteo|Máquina|Hack_Squat|5.0|Apoie costas e ombros na máquina;Desça controlando até 90 graus ou um pouco mais;Empurre com o pé inteiro|Não tire o quadril do encosto.
leg-press|Leg press 45|quadriceps|gluteo,posterior|Máquina|Leg_Press|3.5|Pés na largura dos ombros na plataforma;Desça até perto de 90 graus nos joelhos;Empurre sem travar os joelhos|Se o quadril sair do banco, desça menos.
cadeira-extensora|Cadeira extensora|quadriceps||Máquina|Leg_Extensions|3.5|Ajuste o rolo acima dos tornozelos;Estenda os joelhos e segure 1 segundo;Desça devagar|Joelhos alinhados com o eixo da máquina.
afundo|Afundo com halteres|quadriceps|gluteo,posterior|Halteres|Dumbbell_Lunges|3.5|Dê um passo à frente;Desça até os dois joelhos perto de 90 graus;Empurre e volte|Mantenha o tronco reto e o passo firme.
bulgaro|Agachamento búlgaro|quadriceps|gluteo,posterior|Halteres e banco|Split_Squat_with_Dumbbells|3.5|Apoie o pé de trás em um banco baixo;Desça até a coxa da frente ficar paralela ao chão;Suba empurrando com o pé da frente|Comece sem carga até ganhar equilíbrio.

levantamento-terra|Levantamento terra|posterior|gluteo,costas,quadriceps|Barra|Barbell_Deadlift|5.0|Pés na largura do quadril e barra junto às canelas;Suba empurrando o chão com a coluna neutra;Desça com a barra perto do corpo|Aprenda a técnica com carga leve e supervisão.
stiff|Stiff com barra|posterior|gluteo,costas|Barra|Stiff-Legged_Barbell_Deadlift|3.5|Em pé, joelhos levemente dobrados;Leve o quadril para trás descendo a barra;Suba contraindo os glúteos|Pare de descer quando a coluna começar a arredondar.
stiff-halter|Stiff com halteres|posterior|gluteo|Halteres|Stiff-Legged_Dumbbell_Deadlift|3.5|Halteres à frente das coxas;Desça com o quadril para trás;Suba contraindo os glúteos|Halteres próximos às pernas o tempo todo.
mesa-flexora|Mesa flexora|posterior|panturrilha|Máquina|Lying_Leg_Curls|3.5|Deite com o rolo logo acima dos calcanhares;Dobre os joelhos trazendo o rolo;Desça em 2 a 3 segundos|Não levante o quadril do banco.
cadeira-flexora|Cadeira flexora|posterior|panturrilha|Máquina|Seated_Leg_Curl|3.5|Ajuste o encosto e trave as coxas;Puxe os calcanhares para baixo;Volte devagar|Mantenha o quadril no fundo do banco.

elevacao-pelvica|Elevação pélvica|gluteo|posterior|Barra e banco|Barbell_Hip_Thrust|3.5|Apoie as escápulas no banco e a barra no quadril;Suba até alinhar tronco e coxas;Segure 1 segundo e desça|Use uma proteção na barra e não arqueie a lombar.
gluteo-quatro-apoios|Glúteo quatro apoios|gluteo|posterior|Peso do corpo|Glute_Kickback|3.0|Apoie mãos e joelhos no chão;Eleve uma perna para trás contraindo o glúteo;Volte sem encostar o joelho|Não gire o quadril.
abdutora|Cadeira abdutora|gluteo||Máquina|Thigh_Abductor|3.5|Sente com as costas apoiadas;Abra as pernas e segure 1 segundo;Feche controlando|Não deixe os pesos baterem.
adutora|Cadeira adutora|quadriceps|gluteo|Máquina|Thigh_Adductor|3.5|Ajuste a abertura para um alongamento confortável;Feche as pernas;Abra devagar|Comece com abertura menor.

panturrilha-pe|Panturrilha em pé|panturrilha||Máquina|Standing_Calf_Raises|3.5|Apoie a ponta dos pés na plataforma;Suba o máximo e segure 1 segundo;Desça até alongar|Amplitude completa vale mais do que carga.
panturrilha-sentado|Panturrilha sentado|panturrilha||Máquina|Seated_Calf_Raise|3.5|Apoie os joelhos sob a almofada;Suba os calcanhares;Desça até alongar|Sem tranco na parte de baixo.
panturrilha-leg|Panturrilha no leg press|panturrilha||Máquina|Calf_Press_On_The_Leg_Press_Machine|3.5|Apoie só a ponta dos pés na plataforma;Empurre estendendo os tornozelos;Volte até alongar|Mantenha as travas de segurança ativas.

abdominal|Abdominal supra|abdomen||Peso do corpo|Crunches|3.0|Deite com os joelhos dobrados;Suba tirando as escápulas do chão;Desça devagar|Não puxe a cabeça com as mãos.
abdominal-maquina|Abdominal na máquina|abdomen||Máquina|Ab_Crunch_Machine|3.5|Ajuste o banco e segure nas alças;Flexione o tronco à frente;Volte controlando|Quem puxa é o abdômen, não os braços.
abdominal-polia|Abdominal na polia|abdomen||Polia e corda|Cable_Crunch|3.5|Ajoelhe e segure a corda ao lado da cabeça;Flexione o tronco levando os cotovelos às coxas;Volte devagar|O quadril fica parado.
elevacao-pernas|Elevação de pernas na barra|abdomen||Barra fixa|Hanging_Leg_Raise|3.0|Segure na barra com o corpo estável;Eleve as pernas até a altura do quadril;Desça sem balançar|Dobre os joelhos para facilitar.
infra|Abdominal infra|abdomen||Peso do corpo|Reverse_Crunch|3.0|Deite com as pernas elevadas;Traga os joelhos em direção ao peito tirando o quadril do chão;Desça devagar|Mantenha a lombar controlada.
prancha|Prancha|abdomen|ombro|Peso do corpo|Plank|3.0|Apoie antebraços e pontas dos pés;Alinhe cabeça, tronco e pernas;Segure respirando normalmente|Anote os segundos no campo de repetições.
russian-twist|Rotação russa|abdomen||Peso do corpo|Russian_Twist|3.0|Sente e incline o tronco para trás;Gire de um lado para o outro;Mantenha o abdômen contraído|Gire o tronco, não só os braços.

caminhada|Caminhada na esteira|cardio||Esteira|Walking_Treadmill|3.8|Comece leve por 3 minutos;Mantenha um ritmo em que dê para conversar;Reduza nos 2 minutos finais|Evite se apoiar nas barras.
corrida|Corrida na esteira|cardio||Esteira|Running_Treadmill|8.5|Aqueça caminhando por 5 minutos;Corra em ritmo constante;Desacelere aos poucos|Prenda a chave de segurança na roupa.
bicicleta|Bicicleta ergométrica|cardio||Bicicleta|Bicycling_Stationary|6.8|Ajuste o banco na altura do quadril;Pedale em cadência constante;Reduza no final|O joelho não deve estender totalmente.
eliptico|Elíptico|cardio||Elíptico|Elliptical_Trainer|5.0|Pés inteiros nas plataformas;Mantenha a postura ereta;Alterne o sentido se quiser variar|Não jogue o peso nas barras.
escada|Escada|cardio||Simulador de escada|Step_Mill|9.3|Comece em velocidade baixa;Apoie o pé inteiro no degrau;Mantenha o tronco ereto|Use o corrimão só para equilíbrio.
`;

const EXERCISES = RAW.trim().split('\n').filter(Boolean).map(l => {
  const [id, nome, grupo, aux, equip, foto, met, passos, cuidado] = l.split('|');
  return { id, nome, grupo, aux: aux ? aux.split(',') : [], equip, foto, met: +met, passos: passos.split(';'), cuidado };
});

// Treinos prontos: [exercício, séries, repetições, descanso em segundos]
const TEMPLATES = [
  { id: 'peito-triceps', nome: 'Peito e tríceps', dica: 'O tríceps já ajuda nos supinos, então termina o dia bem trabalhado.', itens: [['supino-reto', 4, '8-10', 90], ['supino-inclinado-halter', 3, '8-12', 90], ['peck-deck', 3, '10-12', 60], ['crossover', 3, '12-15', 60], ['triceps-corda', 3, '10-12', 60], ['triceps-testa', 3, '10-12', 60]] },
  { id: 'costas-biceps', nome: 'Costas e bíceps', dica: 'Puxadas e remadas aquecem o bíceps para as roscas do final.', itens: [['puxada-frente', 4, '8-10', 90], ['remada-curvada', 3, '8-10', 90], ['remada-baixa', 3, '10-12', 60], ['pulldown', 3, '12-15', 60], ['rosca-direta', 3, '8-12', 60], ['rosca-martelo', 3, '10-12', 60]] },
  { id: 'pernas-ombros', nome: 'Pernas e ombros', dica: 'Grupos que não competem entre si. Pernas primeiro, porque exigem mais.', itens: [['agachamento', 4, '8-10', 90], ['leg-press', 3, '10-12', 90], ['mesa-flexora', 3, '10-12', 60], ['panturrilha-pe', 4, '12-15', 30], ['desenvolvimento-halter', 3, '8-12', 90], ['elevacao-lateral', 3, '12-15', 60], ['abdominal', 3, '15-20', 30]] },
  { id: 'superior', nome: 'Superiores completo', dica: 'Alterna empurrar e puxar para descansar um lado enquanto o outro trabalha.', itens: [['supino-reto', 4, '8-10', 90], ['puxada-frente', 4, '8-10', 90], ['desenvolvimento-halter', 3, '8-12', 90], ['remada-baixa', 3, '10-12', 60], ['elevacao-lateral', 3, '12-15', 60], ['rosca-direta', 3, '10-12', 60], ['triceps-corda', 3, '10-12', 60]] },
  { id: 'inferior', nome: 'Inferiores e abdômen', dica: 'Do exercício mais pesado para os isolados, com abdômen no final.', itens: [['agachamento', 4, '8-10', 90], ['leg-press', 3, '10-12', 90], ['cadeira-extensora', 3, '12-15', 60], ['stiff', 3, '8-12', 90], ['mesa-flexora', 3, '10-12', 60], ['panturrilha-pe', 4, '12-15', 30], ['prancha', 3, '30-60', 30]] },
  { id: 'quadriceps', nome: 'Pernas com foco em quadríceps', dica: 'Bom para separar do dia de posterior no ABCD.', itens: [['agachamento', 4, '8-10', 90], ['leg-press', 4, '10-12', 90], ['afundo', 3, '10-12', 60], ['cadeira-extensora', 3, '12-15', 60], ['panturrilha-sentado', 4, '12-15', 30]] },
  { id: 'posterior-gluteo', nome: 'Posterior e glúteos', dica: 'Stiff e elevação pélvica vêm antes dos exercícios isolados.', itens: [['stiff', 4, '8-10', 90], ['elevacao-pelvica', 4, '8-12', 90], ['cadeira-flexora', 3, '10-12', 60], ['bulgaro', 3, '10-12', 60], ['abdutora', 3, '15-20', 30], ['panturrilha-pe', 4, '12-15', 30]] },
  { id: 'ombro-trapezio', nome: 'Ombros, trapézio e abdômen', dica: 'Cobre as três partes do ombro e fecha com o centro do corpo.', itens: [['desenvolvimento-halter', 4, '8-10', 90], ['elevacao-lateral', 4, '12-15', 60], ['crucifixo-inverso', 3, '12-15', 60], ['encolhimento', 3, '10-12', 60], ['abdominal-polia', 3, '12-15', 30], ['prancha', 3, '30-60', 30]] },
  { id: 'empurrar', nome: 'Empurrar: peito, ombro e tríceps', dica: 'Todos os movimentos de empurrar no mesmo dia.', itens: [['supino-reto', 4, '8-10', 90], ['supino-inclinado-halter', 3, '8-12', 90], ['desenvolvimento-maquina', 3, '8-12', 90], ['elevacao-lateral', 3, '12-15', 60], ['triceps-corda', 3, '10-12', 60], ['triceps-frances', 3, '10-12', 60]] },
  { id: 'puxar', nome: 'Puxar: costas, posterior de ombro e bíceps', dica: 'Todos os movimentos de puxar no mesmo dia.', itens: [['puxada-frente', 4, '8-10', 90], ['remada-unilateral', 3, '8-12', 60], ['remada-maquina', 3, '10-12', 60], ['face-pull', 3, '12-15', 60], ['rosca-w', 3, '8-12', 60], ['rosca-martelo', 3, '10-12', 60]] },
  { id: 'corpo-todo', nome: 'Corpo todo', dica: 'Para semanas corridas ou para voltar a treinar.', itens: [['leg-press', 3, '10-12', 90], ['supino-maquina', 3, '10-12', 60], ['puxada-frente', 3, '10-12', 60], ['cadeira-flexora', 3, '10-12', 60], ['desenvolvimento-maquina', 3, '10-12', 60], ['abdominal', 3, '15-20', 30]] },
  { id: 'cardio-abdomen', nome: 'Cardio e abdômen', dica: 'Complemento leve para dias entre os treinos pesados.', itens: [['bicicleta', 1, '20', 60], ['abdominal', 3, '15-20', 30], ['infra', 3, '12-15', 30], ['prancha', 3, '30-60', 30]] }
];

const DEFAULT_SPLITS = {
  2: ['superior', 'inferior'],
  3: ['peito-triceps', 'costas-biceps', 'pernas-ombros'],
  4: ['peito-triceps', 'costas-biceps', 'quadriceps', 'ombro-trapezio']
};
