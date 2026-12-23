import {closeLoadingProject} from '../reducers/modals';
import {startOver as startOverState} from '../reducers/project-state';
import {setFileHandle} from '../reducers/tw';

/**
 * Desktop fork (section 488): gives up the project that is being loaded, also when that load hangs, and opens a new one.
 * The file it came from is forgotten, so Save never writes the new project over it.
 * @param {Function} dispatch - the store's dispatch
 * @param {VirtualMachine} vm - the VM
 */
const startOver = (dispatch, vm) => {
    vm.cancelProjectLoad();
    dispatch(startOverState());
    dispatch(closeLoadingProject());
    dispatch(setFileHandle(null));
};

export default startOver;
