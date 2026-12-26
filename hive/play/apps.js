/* apps.js — the apps, and what a new child is offered before an app has said anything itself.
   All seven live inside the Hive: one child, one purse, one plan. `from` is the youngest age band an app is planned for (Money starts at 8). */
window.HIVE_APPS = [
  { id: 'trivia', name: 'Trivia', line: 'Facts and games', color: '#FF9FCE', here: true, go: 'trivia/' },
  { id: 'bee', name: 'Bee', line: 'Spelling', color: '#FFC233', here: true, go: 'bee/' },
  { id: 'maths', name: 'Maths', line: 'Numbers', color: '#86C5FF', here: true, go: 'maths/' },
  { id: 'english', name: 'English', line: 'Reading and speaking', color: '#FF9D73', here: true, go: 'english/' },
  { id: 'geography', name: 'Geography', line: 'Maps and places', color: '#8EDB8A', here: true, go: 'geography/' },
  { id: 'india', name: 'India', line: 'Stories and Hindi', color: '#5FD6C4', here: true, go: 'india/' },
  { id: 'finance', name: 'Money', line: 'A town of your own', color: '#BBA8FF', here: true, go: 'finance/', from: 1 }
];
window.HIVE_FIRST = [[
  { app: 'trivia', id: 'cards', title: 'Ten fact cards', line: 'Guess, then turn it over', mins: 5, go: '#/cards' },
  { app: 'trivia', id: 'set', title: 'Animals, set 1', line: 'Ten questions', mins: 6, go: '#/topic/animals' },
  { app: 'trivia', id: 'game', title: 'Play one game', line: 'Seventeen to choose from', mins: 5, go: '#/play' }
], [
  { app: 'maths', id: 'stop', title: 'Start your maths road', line: 'Find your level first', mins: 8, go: '#/continue' }
], [
  { app: 'bee', id: 'go', title: 'Your first spelling lesson', line: 'Hear it, then spell it', mins: 8, go: '#/continue' }
], [
  { app: 'english', id: 'go', title: 'Start your English road', line: 'Words, stories and speaking', mins: 8, go: '#/continue' }
], [
  { app: 'geography', id: 'go', title: 'Set off round the world', line: 'Your first stop on the map', mins: 8, go: '#/continue' }
], [
  { app: 'india', id: 'go', title: 'Hear a story from India', line: 'Your first tale', mins: 8, go: '#/continue' }
], [
  { app: 'finance', id: 'go', title: 'Arrive in Bizzington', line: 'Your first wallet and first wage', mins: 8, go: '#/continue' }
]];
window.HIVE_FACES = [['brainiac', 'Brainiac'], ['beaker', 'Beaker'], ['capy', 'Capy'], ['ottie', 'Ottie'], ['pengu', 'Pengu'], ['duckie', 'Duckie'], ['star', 'Star'], ['alien', 'Alien'], ['rexy', 'Rexy'], ['trice', 'Trice'], ['froggy', 'Froggy'], ['uni', 'Uni']];
