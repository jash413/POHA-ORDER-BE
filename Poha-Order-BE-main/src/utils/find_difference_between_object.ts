import dayjs from 'dayjs';

const isDateSame = (d1: Date, d2: Date): boolean => {
  const date1 = dayjs(d1).format('YYYY-MM-DD');
  const date2 = dayjs(d2).format('YYYY-MM-DD');
  return date1 === date2;
};

const isTimeSame = (d1: string | Date, d2: string | Date): boolean => {
  const time1 = dayjs(d1).format('HH:mm:ss');
  const time2 = dayjs(d2).format('HH:mm:ss');
  return time1 === time2;
};

interface AnyObject {
  [key: string]: any;
}

export const getChangedFields = (
  originalObj: AnyObject,
  updatedObj: AnyObject
): AnyObject => {
  const keys = Object.keys(updatedObj);
  const diff: AnyObject = {};
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];

    if (Array.isArray(updatedObj[key])) {
      const isSame = isArraySame(originalObj[key], updatedObj[key]);
      if (!isSame) {
        diff[key] = originalObj[key];
      }
    } else if (updatedObj[key] instanceof Date) {
      const isDateEqual = isDateSame(originalObj[key], updatedObj[key]);
      const isTimeEqual = isTimeSame(originalObj[key], updatedObj[key]);

      if (!isDateEqual || !isTimeEqual) {
        diff[key] = originalObj[key];
      }
    } else if (updatedObj[key] && typeof updatedObj[key] === 'object') {
      const val = isObjSame(originalObj[key], updatedObj[key]);
      if (!val) {
        diff[key] = originalObj[key];
      }
    } else if (originalObj[key] !== updatedObj[key]) {
      diff[key] = originalObj[key];
    }
  }
  return diff;
};

function isObjSame(originalObj: AnyObject, updatedObj: AnyObject): boolean {
  const keys = Object.keys(updatedObj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];

    if (Array.isArray(updatedObj[key])) {
      const isSame = isArraySame(originalObj[key], updatedObj[key]);
      if (!isSame) {
        return false;
      }
    } else if (updatedObj[key] && typeof updatedObj[key] === 'object') {
      const val = isObjSame(originalObj[key], updatedObj[key]);
      if (!val) {
        return false;
      }
    } else if (updatedObj[key] instanceof Date) {
      const isDateEqual = isDateSame(originalObj[key], updatedObj[key]);
      const isTimeEqual = isTimeSame(originalObj[key], updatedObj[key]);
      if (!isDateEqual || !isTimeEqual) {
        return false;
      }
    } else if (updatedObj[key] !== originalObj[key]) {
      return false;
    }
  }
  return true;
}

function isArraySame(arr1: any[], arr2: any[]): boolean {
  if (arr1.length !== arr2.length) return false;
  const maxLength = Math.max(arr1.length, arr2.length);
  for (let i = 0; i < maxLength; i++) {
    if (typeof arr1[i] === 'object' && typeof arr2[i] === 'object') {
      const val = isObjSame(arr1[i], arr2[i]);
      if (!val) {
        return false;
      }
    } else if (arr1[i] !== arr2[i]) {
      return false;
    }
  }
  return true;
}
