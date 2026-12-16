(() => {
  const CARD_MS = 300, REACH = .24, TILT = 5;

  function deal(host, count, ms) {
    const deck = document.createElement('div');
    deck.className = 'deck';
    for (let i = 0; i < count; i++) {
      const card = document.createElement('i'), depth = count - 1 - i, side = depth % 2 ? -1 : 1;
      const rest = `translate(0, ${depth * 5}px) scale(${1 - depth * .018})`;
      card.style.transform = rest;
      card.style.zIndex = i + count;
      deck.append(card);
      card.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
      card.animate([
        { transform: rest, zIndex: i + count, easing: 'cubic-bezier(.3, 0, .3, 1)' },
        { transform: `translate(${side * REACH * 100}%, -10px) rotate(${side * TILT}deg)`, zIndex: i + count, offset: .5, easing: 'cubic-bezier(.4, 0, .3, 1)' },
        { transform: `translate(0, ${(count - 1) * 5}px) scale(${1 - (count - 1) * .018})`, zIndex: depth * -1 },
      ], { duration: CARD_MS, delay: depth * (ms - CARD_MS) / Math.max(1, count - 1), fill: 'forwards' });
    }
    host.append(deck);
    return deck;
  }

  window.Shuffle = { deal };
})();
