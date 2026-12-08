<template>
  <fieldset class="b-view">
    <legend class="b-view-legend">Ansicht</legend>
    <input
      id="ansicht-einfach"
      class="b-view-input"
      type="radio"
      name="ansicht"
      value="einfach"
      checked
      data-b-view
    />
    <label for="ansicht-einfach" class="b-view-option">Einfach</label>
    <input
      id="ansicht-ausfuehrlich"
      class="b-view-input"
      type="radio"
      name="ansicht"
      value="ausfuehrlich"
      data-b-view
    />
    <label for="ansicht-ausfuehrlich" class="b-view-option">Ausführlich</label>
  </fieldset>
</template>
