/**
 * Faces of the Elves (spec 0144), 13 wide: long, fine, the eyes set aslant. k l m skin, r the brows, E the white
 * of an eye, F its pupil, a b spirit light. The ears are drawn by the kit, and move.
 */
import { part } from '../build';

const art = (block: string): readonly string[] => part('', block).rows;

export type ElfFace = 'maid' | 'lord' | 'hooded' | 'beaked' | 'pale' | 'dancer';
export const ELF_FACES: Readonly<Record<ElfFace, readonly string[]>> = {
  maid: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkkkkkkkl.
    .krkkkkkkkrl.
    .kkrrkkkrrkl.
    .kkoEFkoEFkl.
    .klkEFkkEFll.
    ..kkkklkkkl..
    ..kkkkllkkl..
    ...kkkmmkl...
    ...lkkkkkl...
    ....lkkl.....
    .....ll......
  `),
  lord: art(`
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkkkkkkkkkl.
    .rkkkkkkkkrl.
    .krrrkkrrrll.
    .kkoEFkoEFll.
    .lkkkklkkkll.
    ..kkkklkkkl..
    ..lkkkllkkl..
    ..lkkkkkkkl..
    ...lkoooll...
    ...llkkklm...
    ....llllm....
    .....mm......
  `),
  /** Two eyes over a scarf, the rest in shade. */
  hooded: art(`
    ....mmmmmm...
    ..mmmmmmmmm..
    .mmmmmmmmmmm.
    .omllllllmmo.
    .orrllllrrmo.
    .ollEFllEFlo.
    .omllllllmmo.
    .PPPPPQQQQQR.
    ..PPQQQQQQR..
    ..PQQQQQRRR..
    ...QQQQRRR...
    ....RRRRS....
  `),
  /** The mask of a bird of prey. */
  beaked: art(`
    ....zzzzzz...
    ..zWWzzzzzd..
    .zWWzzzzzzdd.
    .zzdzzzzzdzd.
    .zoooddooozd.
    .zoaaoWzoaao.
    .zzooWWWzoozd
    ..zzWWWWWWzzd
    ...zdoWWWWWWd
    .....ooozWWWd
    ....mlk..oWWd
    ....mmll...Wd
    .....mm......
  `),
  /** Bloodless, no pupils, a line of ash under each eye. */
  pale: art(`
    ....WWWWWW...
    ..WWWWWWWWz..
    .WWWWWWWWWWz.
    .zzWWWWWWzzz.
    .oozzWWzzooz.
    .oaaoWzoaaoz.
    .zooozzoooz..
    ..WooWWooWz..
    ..zWoWzoWz...
    ..zWWWWWWz...
    ...zoooooz...
    ...dzWWWzd...
    ....dzzzd....
  `),
  /** Eyes shut, listening to the music; a leaf painted on one cheek. */
  dancer: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkkkkkkkl.
    .kkrkkkkrkkl.
    .krkkkkkkrkl.
    .kokkokokkol.
    .klooklkoolk.
    ..Pkkklkkkl..
    ..PQkkllkkl..
    ...Qkkmmkl...
    ...lkkkkkl...
    ....lkkl.....
    .....ll......
  `),
};
