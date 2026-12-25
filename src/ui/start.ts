/** The page's entry: hear from the desktop shell first, then load the game, whose modules read settings as they load. */
import { bootDesktop } from '../platform/desktop';

void bootDesktop().then(() => import('./main'));
