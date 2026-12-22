import React from 'react';
import PropTypes from 'prop-types';


const TextInput = (props) => {
    const label = props.label;
    const extraClassName = props.extraClassName;

    delete props.label;
    delete props.extraClassName;

    return (
        <div className="oc-field">
            <label className="oc-label" htmlFor={props.id}>{label}</label>
            <div className="oc-row">
                <input className={`oc-input ${extraClassName ? extraClassName : ''}`} {...props}
                       placeholder={props.placeholder ? props.placeholder : null}/>
            </div>
        </div>);
};

TextInput.propTypes = {
    placeholder: PropTypes.object,
    label: PropTypes.object,
    id: PropTypes.string,
    extraClassName: PropTypes.string,
}

export default TextInput;
