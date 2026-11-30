import { basicItem, basicShipment, catalog, sequence } from './scenarios.mjs?v=condition-options-1';

export const maxProductsPerBlock = 4;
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
    return maxProductsPerBlock - (paused.get(group)?.length || 0);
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

  function addProduct(id) {
    if (s.cart.includes(id)) return true;
    const item = s.items[id] || basicItem(id);
    const previous = s.items[id]?.group;
    const reserved = paused.get(previous) || [];
    const returning = reserved.some(line => line.id === id);
    const available = blockNumbers.filter(g => itemsIn(g).length < capacity(g));
    const vacant = available.find(g => !paused.has(g) && !itemsIn(g).length);
    let group = previous;
    if (!returning && !available.includes(previous)) {
      group = available.find(g => s.shipping[g]?.seller === item.seller) || vacant
        || available.find(g => itemsIn(g).some(key => s.items[key].seller === item.seller))
        || available[0];
    }
    if (!group) return false;
    if (returning) {
      const remaining = reserved.filter(line => line.id !== id);
      if (remaining.length) paused.set(group, remaining);
      else paused.delete(group);
    }
    if (!s.shipping[group] || (group === vacant && s.shipping[group].seller !== item.seller)) {
      initShipment(group, item.seller);
    }
    item.group = group;
    s.items[id] = item;
    s.cart.push(id);
    s.quantities[id] = 1;
    s.checkoutSelections[id] = true;
    return true;
  }

  function sync() {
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

  return {sync, addProduct, itemsIn, capacity, setEnabled, resize};
}
