import { useState } from 'react';
import { getApiErrorMessage } from '../../../infrastructure/api/interceptors';
import { shrinkImage } from '../../../shared/utils/shrinkImage';
import { CccdUploadResponse, sellerKycService } from '../services/sellerKycService';

const MAX_SIZE = 10 * 1024 * 1024;
const FAILURES_BEFORE_FORCE = 2;

export interface CccdUploadState {
    busy: boolean;
    error: string | null;
    failures: number;
    rejectedFile: File | null;
}

const INITIAL: CccdUploadState = { busy: false, error: null, failures: 0, rejectedFile: null };

export function useCccdUpload(
    side: 'front' | 'back',
    currentFilename: string | undefined,
    onAccepted: (result: CccdUploadResponse) => void,
) {
    const [state, setState] = useState<CccdUploadState>(INITIAL);

    const upload = async (file: File, force = false) => {
        setState(prev => ({ ...prev, busy: true, error: null }));
        try {
            const image = await shrinkImage(file);
            if (image.size > MAX_SIZE) {
                setState(prev => ({ ...prev, busy: false, error: 'Kích thước ảnh không được vượt quá 10MB.' }));
                return;
            }
            const result = await sellerKycService.uploadCccd(image, side, { force, replaces: currentFilename });
            if (result.accepted) {
                setState(INITIAL);
                onAccepted(result);
                return;
            }
            setState(prev => ({
                busy: false,
                error: result.message || 'Ảnh không hợp lệ.',
                failures: prev.failures + (result.can_force ? 1 : 0),
                rejectedFile: result.can_force ? file : null,
            }));
        } catch (err) {
            setState(prev => ({ ...prev, busy: false, error: getApiErrorMessage(err, 'Tải ảnh thất bại. Vui lòng thử lại.') }));
        }
    };

    const canForce = !state.busy && state.failures >= FAILURES_BEFORE_FORCE && !!state.rejectedFile;
    const forceUpload = () => { if (state.rejectedFile) void upload(state.rejectedFile, true); };

    return { busy: state.busy, error: state.error, canForce, upload, forceUpload };
}
