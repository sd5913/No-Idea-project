(() => {
  'use strict';

  const data = JSON.parse(document.getElementById('game-data').textContent);
  const cinematics = window.createElementalJourneyCinematics(data);
  const audio = window.createElementalJourneyAudio(data.audio);
  for (const button of document.querySelectorAll('[data-cinematic]')) {
    button.addEventListener('click', event => {
      if (audio.unlock(event)) void audio.startBgm();
      cinematics.reset();
      cinematics.play(button.dataset.cinematic, () => button.focus({ preventScroll: true }));
    });
  }
})();
