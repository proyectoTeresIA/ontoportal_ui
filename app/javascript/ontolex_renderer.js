// Navigable entities - tienen su propia sección en el frontend
var navigableEntities = {
  lexicalForm: 'forms',
  form: 'forms',
  sense: 'lexical_senses',
  lexicalSense: 'lexical_senses',
  isLexicalizedSenseOf: 'lexical_concepts',
  isSenseOf: 'lexical_entries',
  evokes: 'lexical_concepts',
  isEvokedBy: 'lexical_entries',
  lexicalConcept: 'lexical_concepts',
  translation: 'lexical_senses',
  synonym: 'lexical_senses',
  broader: 'lexical_concepts',
  narrower: 'lexical_concepts',
  related: 'lexical_concepts',
  lexicalizedSense: 'lexical_senses',
  influenced: 'lexical_entries',
  hasDerivation: 'lexical_entries',
  differentFrom: 'lexical_concepts',
  antonym: 'lexical_concepts',
  mappingRelation: 'lexical_concepts',
  broadMatch: 'lexical_concepts',
  closeMatch: 'lexical_concepts',
  exactMatch: 'lexical_concepts',
  narrowMatch: 'lexical_concepts',
  relatedMatch: 'lexical_concepts',
  isPartOf: 'lexical_concepts',
  hasPart: 'lexical_concepts',
  capital: 'lexical_concepts',
  currency: 'lexical_concepts',
  causedBy: 'lexical_entries',
  precedesInTime: 'lexical_entries',
  followsInTime: 'lexical_entries',
  hasLocation: 'lexical_entries',
};

// Embedded objects - deben expandirse inline mostrando todos sus campos
var embeddedObjects = [
  'inScheme',
  'source',
  'resourceCreator',
  'definition',
  'note',
  'signedForm',
  'signedRep',
  'usageExample',
  'usage',
  'reference',
  'video',
  'wasDerivedFrom',
  'wasInfluencedBy',
  'hasDerivation',
  'activity',
  'agent',
];

// Fields to skip rendering
var skipFields = ['@type', '@context', 'links', 'submission'];

window.OntolexRenderer = {
  raingDefinitionLink: function (value, ontology) {
    if (ontology !== 'DEI_RAING' || typeof value !== 'string' ||
        !value.startsWith('https://diccionario.raing.es/es/lema/')) return '';

    return '<a data-turbo="false" href="' + this.escapeHtml(value) + '">' +
      this.escapeHtml(window.ONTOLEX_TRANSLATIONS.raing_definition) + '</a>';
  },

  // Translate a property key - tries to fetch from window.ONTOLEX_TRANSLATIONS.properties first
  translateProperty: function (key) {
    if (
      window.ONTOLEX_TRANSLATIONS &&
      window.ONTOLEX_TRANSLATIONS.properties &&
      window.ONTOLEX_TRANSLATIONS.properties[key]
    ) {
      return window.ONTOLEX_TRANSLATIONS.properties[key];
    }

    // Fallback: format key as human-readable label
    if (key === '@id') {
      return 'ID';
    }
    return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function (str) {
      return str.toUpperCase();
    });
  },

  // Translate a vocabulary value (URI fragment) using window.ONTOLEX_TRANSLATIONS.vocabulary_values
  translateValue: function (fragment) {
    if (
      window.ONTOLEX_TRANSLATIONS &&
      window.ONTOLEX_TRANSLATIONS.vocabulary_values &&
      window.ONTOLEX_TRANSLATIONS.vocabulary_values[fragment]
    ) {
      return window.ONTOLEX_TRANSLATIONS.vocabulary_values[fragment];
    }
    return fragment;
  },

  // Generic function to render all fields of an entity as a Bootstrap striped table.
  // options.crossOntologyMap: { conceptUri -> targetOntologyAcronym } for cross-ontology link resolution
  renderAllFields: function (data, ontAcronym, basePath, options) {
    options = options || {};
    var crossOntologyMap = options.crossOntologyMap || {};
    var crossOntologyPredicates = { closeMatch: true, exactMatch: true, related: true };

    var html = '<table class="table table-striped ontolex-properties-table">';
    html += '<tbody>';

    for (var key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
      if (skipFields.indexOf(key) !== -1) continue;

      var value = data[key];
      if (value === null || value === undefined) continue;
      if (Array.isArray(value) && value.length === 0) continue;
      if (typeof value === 'string' && value.trim() === '') continue;

      // Determinar si este campo es navegable o embebido
      var isNavigable = Object.prototype.hasOwnProperty.call(navigableEntities, key);
      var isEmbedded = embeddedObjects.indexOf(key) !== -1;

      // Format field label using translation
      var label = this.translateProperty(key);

      // For the three SKOS cross-ontology predicates, pass the crossOntologyMap
      var fieldCrossMap = Object.prototype.hasOwnProperty.call(crossOntologyPredicates, key) ? crossOntologyMap : null;

      html += '<tr>';
      html += '<th scope="row" class="property-label" style="width: 30%;">' + label + '</th>';
      html +=
        '<td class="property-value">' +
        this.renderFieldValue(
          value,
          key,
          isNavigable ? navigableEntities[key] : null,
          ontAcronym,
          isEmbedded,
          basePath,
          fieldCrossMap,
        ) +
        '</td>';
      html += '</tr>';
    }

    html += '</tbody>';
    html += '</table>';
    return html;
  },

  renderFieldValue: function (value, fieldName, entityType, ontAcronym, isEmbedded, basePath, crossOntologyMap) {
    crossOntologyMap = crossOntologyMap || null;

    if (Array.isArray(value)) {
      if (value.length === 0) return '<span class="text-muted">-</span>';

      // Check if all items are embedded objects
      var hasEmbeddedObjects =
        isEmbedded &&
        value.some(function (item) {
          return typeof item === 'object' && item !== null;
        });

      if (hasEmbeddedObjects) {
        // Create collapsible sections for each embedded object
        var html = '<div class="embedded-objects-list">';
        for (var i = 0; i < value.length; i++) {
          var collapseId = 'collapse-' + fieldName + '-' + i + '-' + Math.random().toString(36).substr(2, 9);
          var itemLabel = this.getEmbeddedObjectLabel(value[i], i);

          html += '<div class="embedded-item mb-2">';
          html +=
            '<button class="btn btn-sm btn-outline-secondary w-100 text-start d-flex align-items-center justify-content-between collapsed" ';
          html +=
            'type="button" data-bs-toggle="collapse" data-bs-target="#' +
            collapseId +
            '" aria-expanded="false" aria-controls="' +
            collapseId +
            '">';
          html += '<span><i class="fas fa-chevron-right me-2 collapse-icon"></i>' + itemLabel + '</span>';
          html += '</button>';
          html += '<div class="collapse" id="' + collapseId + '">';
          html += '<div class="card card-body mt-1">';
          html += this.renderSingleValue(
            value[i],
            fieldName,
            entityType,
            ontAcronym,
            isEmbedded,
            basePath,
            crossOntologyMap,
          );
          html += '</div>';
          html += '</div>';
          html += '</div>';
        }
        html += '</div>';
        return html;
      } else {
        // Regular list for simple values
        var listHtml = '<ul class="list-unstyled mb-0">';
        for (var j = 0; j < value.length; j++) {
          listHtml +=
            '<li class="mb-1">' +
            this.renderSingleValue(
              value[j],
              fieldName,
              entityType,
              ontAcronym,
              isEmbedded,
              basePath,
              crossOntologyMap,
            ) +
            '</li>';
        }
        listHtml += '</ul>';
        return listHtml;
      }
    } else {
      return this.renderSingleValue(value, fieldName, entityType, ontAcronym, isEmbedded, basePath, crossOntologyMap);
    }
  },

  // Helper to get a label for an embedded object
  getEmbeddedObjectLabel: function (obj, index) {
    if (typeof obj !== 'object' || obj === null) {
      return 'Item ' + (index + 1);
    }

    // Try to find a meaningful label
    if (obj.label) return this.escapeHtml(obj.label);
    if (obj.prefLabel) return this.escapeHtml(obj.prefLabel);
    if (obj.value) return this.escapeHtml(obj.value);
    if (obj.writtenRep) return this.escapeHtml(obj.writtenRep);
    if (obj['@type']) return this.extractIdFragment(obj['@type']) + ' ' + (index + 1);

    return 'Item ' + (index + 1);
  },

  // crossOntologyMap: optional { conceptUri -> targetOntologyAcronym }
  renderSingleValue: function (value, fieldName, entityType, ontAcronym, isEmbedded, basePath, crossOntologyMap) {
    crossOntologyMap = crossOntologyMap || null;

    // Si es un objeto embebido, expandirlo mostrando todos sus campos
    if (isEmbedded && typeof value === 'object' && value !== null) {
      return this.renderEmbeddedObject(value, ontAcronym, basePath, fieldName);
    }

    if (typeof value === 'object' && value !== null && value['@id']) {
      // It's a reference to another entity
      // Normalize @id: may be a plain string or an object with .uri
      var rawId = value['@id'];
      var conceptUri = typeof rawId === 'string' ? rawId : rawId && (rawId.uri || rawId['@id'] || null);
      var objLabel =
        value.label ||
        value.prefLabel ||
        value.writtenRep ||
        value.value ||
        (conceptUri ? this.extractIdFragment(conceptUri) : 'item');
      if (entityType) {
        // Use target ontology from cross-ontology map if available
        var objOntAcronym =
          crossOntologyMap && conceptUri && crossOntologyMap[conceptUri] ? crossOntologyMap[conceptUri] : ontAcronym;
        var objLinkUrl =
          basePath +
          '/ontologies/' +
          objOntAcronym +
          '?p=' +
          entityType +
          '&id=' +
          encodeURIComponent(conceptUri || '');
        var crossBadge =
          objOntAcronym !== ontAcronym
            ? '<span class="ontolex-badge badge-ontology me-1" title="' +
              objOntAcronym +
              '">' +
              objOntAcronym +
              '</span>'
            : '';
        return (
          '<a href="' +
          objLinkUrl +
          '" class="entity-link text-decoration-none" data-turbo-frame="_top" data-entity-link="true">' +
          crossBadge +
          '<i class="fas fa-link me-1"></i>' +
          this.escapeHtml(objLabel) +
          '</a>'
        );
      } else {
        return '<span class="ontolex-value">' + this.escapeHtml(objLabel) + '</span>';
      }
    } else if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
      // It's a URI
      if (entityType) {
        // Use target ontology from cross-ontology map if available
        var strOntAcronym = crossOntologyMap && crossOntologyMap[value] ? crossOntologyMap[value] : ontAcronym;
        var uriLabel = this.extractIdFragment(value);
        var uriLinkUrl =
          basePath + '/ontologies/' + strOntAcronym + '?p=' + entityType + '&id=' + encodeURIComponent(value);
        var strCrossBadge =
          strOntAcronym !== ontAcronym
            ? '<span class="ontolex-badge badge-language me-1" title="' +
              strOntAcronym +
              '">' +
              strOntAcronym +
              '</span>'
            : '';
        return (
          '<a href="' +
          uriLinkUrl +
          '" class="entity-link text-decoration-none" data-turbo-frame="_top" data-entity-link="true">' +
          strCrossBadge +
          '<i class="fas fa-link me-1"></i>' +
          this.escapeHtml(uriLabel) +
          '</a>'
        );
      } else {
        // Extract vocabulary term or show full URI
        var fragment = this.extractIdIfVocabularyTerm(value);
        return (
          '<span class="ontolex-badge" title="' +
          value +
          '">' +
          this.escapeHtml(this.translateValue(fragment)) +
          '</span>'
        );
      }
    } else {
      // Simple value
      return '<span>' + this.escapeHtml(String(value)) + '</span>';
    }
  },

  // Renderizar un objeto embebido mostrando todos sus campos en una tabla anidada
  renderEmbeddedObject: function (obj, ontAcronym, basePath, parentField) {
    var html = '<div class="embedded-object-table">';
    html += '<table class="table table-sm table-striped mb-0">';
    html += '<tbody>';

    var embeddedFieldsToSkip = skipFields.concat(['hasDerivation', 'wasAssociatedFor', 'influenced']);

    // Primero mostrar el @id si existe
    if (obj['@id']) {
      html += '<tr>';
      html += '<th scope="row" style="width: 35%;">ID</th>';
      html += '<td><span class="ontolex-badge">' + this.escapeHtml(obj['@id']) + '</span></td>';
      html += '</tr>';
    }

    // Luego mostrar el resto de campos
    for (var key in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
      if (
        key === '@id' ||
        (embeddedFieldsToSkip.indexOf(key) !== -1 &&
          (typeof obj[key] !== 'object' || (Array.isArray(obj[key]) && obj[key].forEach((v) => typeof v) !== 'object')))
      )
        continue;

      var val = obj[key];
      if (val === null || val === undefined) continue;
      if (Array.isArray(val) && val.length === 0) continue;
      if (typeof val === 'string' && val.trim() === '') continue;

      var fieldLabel = this.translateProperty(key);

      html += '<tr>';
      html += '<th scope="row" style="width: 35%;">' + fieldLabel + '</th>';
      var link = parentField === 'definition' && (key === 'label' || key === 'value') &&
        this.raingDefinitionLink(val, ontAcronym);
      html += '<td>' + (link || this.renderEmbeddedFieldValue(val, key, ontAcronym, basePath)) + '</td>';
      html += '</tr>';
    }

    html += '</tbody>';
    html += '</table>';
    html += '</div>';
    return html;
  },

  // Renderizar el valor de un campo dentro de un objeto embebido
  renderEmbeddedFieldValue: function (value, fieldName, ontAcronym, basePath) {
    if (Array.isArray(value)) {
      if (value.length === 0) return '<span class="text-muted">-</span>';
      var items = [];
      for (var i = 0; i < value.length; i++) {
        items.push(
          this.renderEmbeddedSingleValue(
            value[i],
            fieldName,
            ontAcronym,
            navigableEntities[fieldName],
            embeddedObjects.indexOf(fieldName) !== -1,
            basePath,
          ),
        );
      }
      return items;
    } else {
      return this.renderEmbeddedSingleValue(
        value,
        fieldName,
        ontAcronym,
        navigableEntities[fieldName],
        embeddedObjects.indexOf(fieldName) !== -1,
        basePath,
      );
    }
  },

  // Renderizar un valor simple dentro de un objeto embebido
  renderEmbeddedSingleValue: function (value, fieldName, ontAcronym, entityType, isNestedEmbedded, basePath) {
    // Si es un objeto embebido anidado, expandirlo recursivamente
    if (isNestedEmbedded && typeof value === 'object' && value !== null) {
      return this.renderEmbeddedObject(value, ontAcronym, basePath, fieldName);
    }

    if (typeof value === 'object' && value !== null && value['@id']) {
      var embLabel =
        value.label || value.prefLabel || value.writtenRep || value.value || this.extractIdFragment(value['@id']);
      if (entityType) {
        var embLinkUrl =
          basePath + '/ontologies/' + ontAcronym + '?p=' + entityType + '&id=' + encodeURIComponent(value['@id']);
        return (
          '<a href="' +
          embLinkUrl +
          '" class="entity-link text-decoration-none" data-turbo-frame="_top" data-entity-link="true">' +
          '<i class="fas fa-link me-1"></i>' +
          this.escapeHtml(embLabel) +
          '</a>'
        );
      } else {
        return '<span>' + this.escapeHtml(embLabel) + '</span>';
      }
    } else if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
      if (entityType) {
        var embUriLabel = this.extractIdFragment(value);
        var embUriLinkUrl =
          basePath + '/ontologies/' + ontAcronym + '?p=' + entityType + '&id=' + encodeURIComponent(value);
        return (
          '<a href="' +
          embUriLinkUrl +
          '" class="entity-link text-decoration-none" data-turbo-frame="_top" data-entity-link="true">' +
          '<i class="fas fa-link me-1"></i>' +
          this.escapeHtml(embUriLabel) +
          '</a>'
        );
      } else {
        return (
          '<span class="ontolex-badge" title="' +
          value +
          '">' +
          this.escapeHtml(this.extractIdIfVocabularyTerm(value)) +
          '</span>'
        );
      }
    } else {
      return '<span>' + this.escapeHtml(String(value)) + '</span>';
    }
  },

  extractIdFragment: function (uri) {
    if (!uri) return '';
    var parts = uri.split(/[#/]/);
    return parts[parts.length - 1] || uri;
  },

  extractIdIfVocabularyTerm: function (uri) {
    if (!uri) return '';
    var vocabularies = [
      'http://purl.org/',
      'http://www.w3.org/',
      'http://lexvo.org/',
      'http://www.lexinfo.net/',
      'https://termlex.oeg.fi.upm.es/',
    ];
    for (var i = 0; i < vocabularies.length; i++) {
      if (uri.startsWith(vocabularies[i])) {
        return this.extractIdFragment(uri);
      }
    }
    return uri;
  },

  escapeHtml: function (text) {
    var map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, function (m) {
      return map[m];
    });
  },
};
