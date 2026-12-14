// ✏️ Edite este arquivo direto no GitHub para mudar o evento.
// Depois do commit, a Vercel publica sozinha em ~1 minuto.
export const EVENTO = {
  nome: 'Amigo secreto da família Costa',
  data: '',            // ex.: '2026-12-24'
  inicio: '18:30',     // início do evento
  troca: '19:30',      // hora da troca de presentes
  local: '',           // ex.: 'Casa da vó'
  valor: '',           // ex.: 'R$ 100'

  participantes: [
    'Marcello', 'Denise', 'Claudia', 'Evandro', 'Eveline', 'Jorge',
    'Nícolas', 'Mariana', 'Luiz', 'Lukas', 'Betina', 'Luísa',
    'Pedro', 'Matheus', 'Renate', 'Francisco',
  ],

  // Pares que não podem se tirar (vale para os dois lados).
  // Ex.: ['Marcello', 'Denise'],
  restricoes: [
  ],

  // Dicas que você já sabe. A pessoa pode trocar pelo link dela.
  dicasIniciais: {
    Betina: 'Vela perfumada pra casa, blusa branca de exercício',
  },
};
