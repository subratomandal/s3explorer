import { useState, useId, useMemo } from 'react';
import { Modal } from '../Modal';
import { validateBucketName } from '../../utils/validation';

interface CreateBucketModalProps {
    isOpen: boolean;
    value: string;
    onChange: (value: string) => void;
    onClose: () => void;
    onCreate: () => Promise<void> | void;
    forcePathStyle?: boolean;
}

export function CreateBucketModal({ isOpen, value, onChange, onClose, onCreate, forcePathStyle = false }: CreateBucketModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [touched, setTouched] = useState(false);
    const inputId = useId();
    const hintId = useId();
    const errorId = useId();

    // Validate on every change
    const validation = useMemo(() => validateBucketName(value, { pathStyle: forcePathStyle }), [value, forcePathStyle]);
    const showError = touched && !validation.valid && value.trim();

    if (!isOpen) return null;

    const handleSubmit = async () => {
        setTouched(true);
        if (isSubmitting || !validation.valid) return;
        setIsSubmitting(true);
        try {
            await onCreate();
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleClose = () => {
        setTouched(false);
        onClose();
    };

    return (
        <Modal title="Create Bucket" onClose={handleClose}>
            <form
                className="space-y-4"
                onSubmit={e => {
                    e.preventDefault();
                    handleSubmit();
                }}
            >
                <div className="space-y-1.5">
                    <label htmlFor={inputId} className="text-sm text-foreground-secondary">
                        Bucket Name
                    </label>
                    <input
                        id={inputId}
                        type="text"
                        placeholder="e.g. my-bucket"
                        value={value}
                        onChange={e => onChange(e.target.value.toLowerCase())}
                        onBlur={() => setTouched(true)}
                        className={`input ${showError ? 'border-accent-red focus:border-accent-red focus:ring-accent-red/20' : ''}`}
                        autoFocus
                        disabled={isSubmitting}
                        autoComplete="off"
                        spellCheck="false"
                        enterKeyHint="done"
                        aria-describedby={showError ? errorId : hintId}
                        aria-invalid={showError ? true : undefined}
                        maxLength={63}
                    />
                    {showError ? (
                        <p id={errorId} className="text-xs text-accent-red" role="alert">
                            {validation.error}
                        </p>
                    ) : (
                        <p id={hintId} className="text-xs text-foreground-muted">
                            {forcePathStyle
                                ? '3-63 characters: lowercase letters, numbers, dots, hyphens, and underscores'
                                : '3-63 characters: lowercase letters, numbers, dots, and hyphens'}
                        </p>
                    )}
                </div>
                <div className="flex justify-end gap-3">
                    <button type="button" onClick={handleClose} className="btn btn-secondary h-9 px-4 text-sm" disabled={isSubmitting}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary h-9 px-4 text-sm"
                        disabled={!validation.valid || isSubmitting}
                    >
                        {isSubmitting ? 'Creating…' : 'Create'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
