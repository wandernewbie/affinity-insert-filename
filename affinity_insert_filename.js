/**
 * name: insert-filename
 * description: Insert the filename of the selected text object.
 * version: 1.0.0
 * author: Wandernewbie
 */

'use strict';

const { app } = require('/application');
const { Document } = require('/document');
const { Selection, TextSelection } = require('/selections');
const { DocumentCommand } = require('/commands');
// UI text is kept separate from the script logic. Add another language by
// adding a locale entry here; missing keys fall back to English.
const MESSAGES = {
    ja: {
        title: 'ファイル名挿入',
        noDocument: 'ドキュメントを開いてください。',
        selectOneTextObject: 'テキストオブジェクトを1つだけ選択してください。',
        selectTextObject: 'テキストオブジェクトを選択してください。',
        documentNameUnavailable: '保存済みドキュメントのファイル名を取得できませんでした。',
        linkedTextFlow: 'リンクされたテキストフレームでは実行できません。テキストフローを解除してから実行してください。',
        readOnlyDocument: '読み取り専用ドキュメントでは実行できません。',
        runError: '処理中にエラーが発生しました。',
    },
    en: {
        title: 'Document Title Inserter',
        noDocument: 'Open a document.',
        selectOneTextObject: 'Select exactly one text object.',
        selectTextObject: 'Select a text object.',
        documentNameUnavailable: 'Could not get the filename of the saved document.',
        linkedTextFlow: 'This script cannot run on linked text frames. Unlink the text flow and try again.',
        readOnlyDocument: 'This document is read-only.',
        runError: 'An error occurred while running the script.',
    },
};

function detectLanguage() {
    try {
        const { Locale } = require('/locale.js');
        const code = Locale.current.isoCode;
        if (typeof code === 'string' && code.length > 0) {
            return code.split(/[-_]/)[0].toLowerCase();
        }
    } catch (error) {
        // If locale information is unavailable, use the English fallback.
    }
    return 'en';
}

function createTranslator(language) {
    const selected = MESSAGES[language] || {};
    const fallback = MESSAGES.en;
    return key => selected[key] ?? fallback[key] ?? key;
}

const t = createTranslator(detectLanguage());
const TITLE = t('title');

function main() {
    try {
        const doc = Document.current;

        if (!doc) {
            app.alert(
                t('noDocument'),
                TITLE
            );
            return;
        }

        // 選択オブジェクトを取得
        // Collect the selected objects.
        const items = [];

        for (const item of doc.selection.items) {
            items.push(item);
        }

        // 1個だけ選択されているか確認
        // Check that exactly one object is selected.
        if (items.length !== 1) {
            app.alert(
                t('selectOneTextObject'),
                TITLE
            );
            return;
        }

        const node = items[0].node;

        // テキストオブジェクトか確認
        // Check that the selected object is a text object.
        if (!node || !node.isTextNode) {
            app.alert(
                t('selectTextObject'),
                TITLE
            );
            return;
        }

        // ドキュメント名を取得
        if (doc.isReadOnly) {
            app.alert(t('readOnlyDocument'), TITLE);
            return;
        }

        // storyRange spans the whole text flow. Avoid replacing text in other
        // linked frames when the user selected only one frame.
        const textFrame = node.textFrameInterface;
        if (textFrame && textFrame.isMultiFrameTextFlow) {
            app.alert(t('linkedTextFlow'), TITLE);
            return;
        }

        // Use the saved file's basename, including its extension. An unsaved
        // document may have a non-empty placeholder in doc.title.
        const documentPath = String(doc.path || '');
        if (doc.mustSaveAs || !documentPath) {
            app.alert(t('documentNameUnavailable'), TITLE);
            return;
        }

        const documentTitle = documentPath.split(/[\\/]/).pop();

        if (!documentTitle) {
            app.alert(
                t('documentNameUnavailable'),
                TITLE
            );
            return;
        }

        // テキスト全体を選択範囲として指定
        // Set the selection range to cover the entire text.
        const range = node.storyRange;

        const selection = Selection.create(doc, node, true);

        const textSelection = TextSelection.create([{
            begin: range.begin,
            end: range.end
        }]);

        selection.addSubSelectionForNode(node, textSelection);

        // 既存テキストをドキュメント名に置換
        // Replace the existing text with the document name.
        const command = DocumentCommand.createSetText(
            selection,
            documentTitle
        );

        doc.executeCommand(command);

    } catch (error) {
        app.alert(
            t('runError') + '\n\n' + String(error),
            TITLE
        );
    }
}

main();
