export const Platform = {
    OS: 'ios',
    select: jest.fn((dict: any) => dict?.ios ?? dict?.default),
};

export const AppState = {
    addEventListener: jest.fn(() => ({remove: jest.fn()})),
    currentState: 'active',
};

export const DeviceEventEmitter = {
    addListener: jest.fn(() => ({remove: jest.fn()})),
    emit: jest.fn(),
};

export const Alert = {
    alert: jest.fn(),
};

export const NativeModules = {};

export default {
    Platform,
    AppState,
    DeviceEventEmitter,
    Alert,
    NativeModules,
};
