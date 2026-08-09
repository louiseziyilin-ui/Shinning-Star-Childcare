/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const getInitials = (name: string): string => {
  if (!name) return '??';
  return name.split(' ').map(part => part[0]).join('').substring(0, 2).toUpperCase();
};
