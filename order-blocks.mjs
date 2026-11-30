import { basicItem, basicShipment, catalog, sequence } from './scenarios.mjs?v=order-blocks-1';

export const blockNumbers = [1, 2, 3];
const inventory = [...new Set([...sequence, ...Object.keys(catalog)])];

export function setupOrderBlocks(s, sellers) {
  // A disabled block keeps its lines outside the live cart and pricing inputs.
  const paused = new Map();
  const itemsIn = group => s.cart.filter(id => s.items[id]?.group === group);

  function availableItems() {
    const reserved = new Set(s.cart);
    for (const lines of paused.values()) for (const line of lines) reserved.add(line.id);
    return inventory.filter(id => !reserved.has(id));
  }

  function capacity(group) {
    const emptyOthers = blockNumbers.filter(n => n !== group && !paused.has(n) && !itemsIn(n).length);
    return itemsIn(group).length + Math.max(0, availableItems().length - emptyOthers.length);
  }

  function initShipment(group, sellerId) {
    if (s.shipping[group] && s.shipping[group].seller !== sellerId) {
      for (const [id,item] of Object.entries(s.items)) {
        if (item.group === group && !s.cart.includes(id)) delete s.items[id];
      }
    }
    const seller = sellers[sellerId];
    s.shipping[group] = {...basicShipment(), seller:sellerId, carrier:seller.carrier,
      delivery:sellerId === 'vladimir' ? 175 : seller.delivery, address:seller.address || '', timing:seller.timing};
    delete s.deliveryModes[group];
    delete s.deliveryChoices[group];
    delete s.deliverySelections[group];
  }

  function restore(group) {
    const lines = paused.get(group) || [];
    for (const {id, quantity, selected} of lines) {
      if (s.cart.includes(id)) continue;
      s.cart.push(id);
      s.quantities[id] = quantity;
      s.checkoutSelections[id] = selected;
    }
    paused.delete(group);
  }

  // Purchases from the checkout, listing and recommendations use the same three slots.
  function sync() {
    // Adding one recommendation only returns that line, even when its block was paused.
    for (const [group,lines] of paused) {
      const remaining = lines.filter(line => !s.cart.includes(line.id));
      if (remaining.length) paused.set(group, remaining);
      else paused.delete(group);
    }
    for (const id of s.cart) {
      if (s.items[id] && s.shipping[s.items[id].group]) continue;
      const item = basicItem(id);
      const free = blockNumbers.filter(n => !paused.has(n) && !itemsIn(n).length);
      let group = blockNumbers.find(n => s.shipping[n]?.seller === item.seller);
      if (free.length > availableItems().length && !free.includes(group)) group = undefined;
      if (!group) {
        group = free[0];
        if (group) initShipment(group, item.seller);
        else {
          group = blockNumbers.find(n => itemsIn(n).some(key => s.items[key].seller === item.seller))
            || blockNumbers.find(n => itemsIn(n).length) || blockNumbers[0];
        }
      }
      item.group = group;
      s.items[id] = item;
    }
    s.cart.sort((a,b) => s.items[a].group - s.items[b].group);
  }

  function addLine(group) {
    const available = availableItems();
    if (!available.length) return;
    if (!s.shipping[group]) {
      const used = Object.values(s.shipping).map(sh => sh.seller);
      const seed = available.find(id => !used.includes(catalog[id].seller)) || available[0];
      initShipment(group, catalog[seed].seller);
    }
    const seller = s.shipping[group].seller;
    const id = available.find(key => catalog[key].seller === seller) || available[0];
    s.items[id] = {...basicItem(id), group, seller};
    s.cart.push(id);
    s.quantities[id] = 1;
    s.checkoutSelections[id] = true;
  }

  function setEnabled(group, enabled) {
    if (!blockNumbers.includes(group)) return;
    const ids = itemsIn(group);
    if (enabled) {
      if (ids.length) return;
      if (paused.has(group)) restore(group);
      else addLine(group);
    } else if (ids.length) {
      const lines = ids.map(id => ({id, quantity:s.quantities[id], selected:s.checkoutSelections[id] !== false}));
      paused.set(group, [...lines, ...(paused.get(group) || [])]);
      const removing = new Set(ids);
      s.cart = s.cart.filter(id => !removing.has(id));
      for (const id of ids) {
        delete s.quantities[id];
        delete s.checkoutSelections[id];
      }
    }
  }

  function resize(group, count) {
    const ids = itemsIn(group);
    if (!ids.length || !Number.isInteger(count) || count < 1 || count > capacity(group)) return;
    for (let i = ids.length; i < count; i++) addLine(group);
    for (const id of ids.slice(count)) {
      s.cart = s.cart.filter(key => key !== id);
      delete s.items[id];
      delete s.quantities[id];
      delete s.checkoutSelections[id];
    }
  }

  return {sync, itemsIn, capacity, setEnabled, resize};
}
