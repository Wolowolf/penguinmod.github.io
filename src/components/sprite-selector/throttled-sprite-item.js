import SpriteSelectorItem from '../../containers/sprite-selector-item.jsx';
import ThrottledPropertyHOC from '../../lib/throttled-property-hoc.jsx';

// a sprite tile whose picture changes at most twice a second (sprite pane, sprite order panel)
export default ThrottledPropertyHOC('asset', 500)(SpriteSelectorItem);
