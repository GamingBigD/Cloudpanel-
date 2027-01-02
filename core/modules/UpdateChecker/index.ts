const modulename = 'UpdateChecker';
import { UpdateDataType } from '@shared/otherTypes';
import { UpdateAvailableEventType } from '@shared/socketioTypes';
import { queryTxApi } from './queryTxApi';

/**
 * Checks for FXServer artifact updates only.
 *
 * CloudCore Panel is a txAdmin fork with its own version scheme
 * (e.g. 8.0.0-beta.3 on top of the txAdmin 8.1.3 base). Comparing that
 * version against upstream txAdmin releases always reports a false
 * "update to 8.1.3" and would make customers replace CloudCore with
 * stock txAdmin. Panel updates therefore come only from the CloudCore
 * GitHub releases (see /cloudcore/update/check); upstream txAdmin
 * update data is intentionally ignored here.
 */
export default class UpdateChecker {
    // Kept for API/socket compatibility, always empty in the fork.
    txaUpdateData?: UpdateDataType;
    fxsUpdateData?: UpdateDataType;

    constructor() {
        setImmediate(() => {
            this.checkForUpdates();
        });
        setInterval(() => {
            this.checkForUpdates();
        }, 15 * 60_000);
    }

    async checkForUpdates() {
        const updates = await queryTxApi();
        if (!updates) return;

        this.txaUpdateData = undefined;
        this.fxsUpdateData = updates.fxs ? {
            version: updates.fxs.version,
            isImportant: updates.fxs.isImportant,
        } : undefined;

        txCore.webServer.webSocket.pushEvent<UpdateAvailableEventType>('updateAvailable', {
            fxserver: this.fxsUpdateData,
            txadmin: undefined,
        });
    }
};
