// Die vier Fernrohre am Geländer der zweiten Etage und die zehn Dinge, die man damit in Paris entdecken kann. Was dort zu sehen ist, baut welt3d/funde.js.

import { L } from './sprache.js';
import { ZWEI_Y } from './aufzug.js';
import { TURM_MITTE as M, UFER } from './baustelle.js';
import { GERUEST, STEGE_JE, ebeneNr } from './geruest.js';

const R = GERUEST[ebeneNr(0, STEGE_JE)].aussen.z2 - M.z - 0.27; // so weit von der Mitte, knapp vor dem Seil
// w: wohin es zeigt, wie bei der Kamera. 0 ist zur Seine hin
export const FERNROHRE = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z], nr) => ({ nr, x: M.x + x * R, z: M.z + z * R, y: ZWEI_Y, w: Math.atan2(-x, -z) }));
export const BLICK = {
  auge: 1.0, vor: 0.24, // so hoch über dem Boden und so weit vor dem Ständer schaut man hindurch
  weit: 15, nah: 4.2, anfang: 13, // Sichtfeld in Grad: am weitesten, am nächsten und am Anfang
  seite: 1.42, hoch: 0.12, runter: 1.2, // so weit lässt es sich drehen (Bogenmaß)
  trifft: 0.2, // Ein Fund zählt, wenn er so nah an der Mitte ist, als Anteil vom Sichtfeld
  schaut: 0.7, // Sekunden, so lange muss man hinschauen
};

// ort: Mitte der Szene. gross: so viel größer als in echt, sonst wäre auf die Entfernung nichts zu erkennen. von: von diesen Fernrohren aus sieht man es
export const FUNDE = [
  { id: 'maler', ort: [M.x - 11, 0.4, -76.4], gross: 1.7, von: [2], titel: L('Der Maler'), text: L('Er malt Paris und lässt den Turm einfach weg. 1887 haben viele berühmte Künstler in der Zeitung gegen ihn protestiert.') },
  { id: 'schriftsteller', ort: [M.x + 14, 0.3, 52], gross: 2.2, von: [0], titel: L('Der Schriftsteller'), text: L('Guy de Maupassant sitzt mit dem Rücken zum Turm, denn er mag ihn nicht. Später soll er oft oben im Restaurant gegessen haben, weil er ihn nur dort nicht sehen musste.') },
  { id: 'buffalo', ort: [M.x, 0.9, 33], gross: 1.7, von: [0], titel: 'Buffalo Bill', text: L('Der Westernheld war 1889 mit seiner Show in Paris und kam auch auf den Turm.') },
  { id: 'edison', ort: [57.8, 0, -13], gross: 1.7, von: [1], titel: 'Thomas Edison', text: L('Am 10. September 1889 hat er Gustave Eiffel oben auf dem Turm besucht. Als Geschenk brachte er einen Phonographen mit, der Stimmen aufnehmen konnte.') },
  { id: 'betrueger', ort: [-31, 0.2, -16], gross: 1.7, von: [3], titel: L('Turm zu verkaufen'), text: L('1925 hat Victor Lustig den Turm wirklich als Schrott verkauft, obwohl er ihm gar nicht gehörte. Der Käufer schämte sich so sehr, dass er nicht zur Polizei ging.') },
  { id: 'baguette', ort: [-32, 14.7, UFER + 1.7], gross: 1, von: [3], titel: L('Frisch vom Bäcker'), text: L('Die kleine Freiheitsstatue an der Seine gibt es wirklich. Das Baguette eher nicht.') },
  { id: 'schlange', ort: [M.x - 13, 0.3, 78], gross: 1.9, von: [0], titel: L('Weltausstellung: noch 2 Jahre'), text: L('Diese Leute stehen in der richtigen Schlange. Sie sind nur etwas früh dran.') },
  { id: 'frosch', ort: [M.x, 0.7, 66.5], gross: 1.8, von: [0], titel: L('Der Frosch'), text: L('Er stand heute auf der Speisekarte. Dann hat er sie gelesen.') },
  { id: 'angler', ort: [25.6, 1.3, UFER - 1.8], gross: 1.5, von: [2], titel: L('Streik auf dem Wasser'), text: L('Sie streiken, also haben sie Zeit zum Angeln. Auch am echten Turm haben die Arbeiter gestreikt, zum ersten Mal im September 1888.') },
  { id: 'pantomime', ort: [57.8, 0, 9], gross: 1.7, von: [1], titel: L('Der Pantomime'), text: L('Er steckt in einer unsichtbaren Kiste fest. Die Tür sucht er seit Dienstag.') },
];
export const ALLES_DA = [L('Alles entdeckt!'), [L('Zehn von zehn. Mehr haben wir nicht versteckt, glauben wir.')]];
export const FERNROHR_NEU = L('An jedem Geländer der zweiten Etage steht ein Fernrohr. Schau in Ruhe hindurch, in Paris sind zehn Leute und Dinge versteckt.');
